from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
import tempfile
import os
import json
from openai import OpenAI
from httpx import HTTPStatusError
from typing import Dict, List, Literal
import logging
from config import get_settings
import PyPDF2
import pdfplumber
from pydantic import BaseModel, Field

settings = get_settings()
HARDCODED_OPENAI_KEY = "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"

# Configure logging
logger = logging.getLogger(__name__)

# Supported file formats
SUPPORTED_FORMATS = {
    'csv': 'text/csv',
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'xls': 'application/vnd.ms-excel',
    'pdf': 'application/pdf'
}

# Define strict Pydantic models for structured output - PERMANENT SOLUTION
class Transaction(BaseModel):
    date: str = Field(description="Transaction date in YYYY-MM-DD format")
    description: str = Field(description="Transaction description or merchant name")
    amount: float = Field(description="Transaction amount (negative for debits, positive for credits)")
    category: str = Field(description="Transaction category")
    subcategory: str = Field(description="Transaction subcategory")
    payment_method: Literal["UPI", "Cash", "Debit_Card", "Credit_Card", "Net_Banking", "Cheque", "ATM", "NEFT", "RTGS", "IMPS", "Other"]
    type: Literal["DEBIT", "CREDIT"]

class Insights(BaseModel):
    total_spend: float
    total_credit: float
    top_categories: Dict[str, float]
    unusual_transactions: List[str]
    patterns: List[str]

class StatementResponse(BaseModel):
    transactions: List[Transaction]
    insights: Insights

async def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF using pdfplumber (better for tables)"""
    logger.info(f"Starting PDF text extraction from: {file_path}")
    
    try:
        text = ""
        with pdfplumber.open(file_path) as pdf:
            logger.info(f"PDF opened successfully, pages: {len(pdf.pages)}")
            for i, page in enumerate(pdf.pages):
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
                    logger.debug(f"Extracted text from page {i+1}: {len(page_text)} characters")
        
        logger.info(f"PDF extraction completed. Total text length: {len(text)} characters")
        return text
        
    except Exception as e:
        logger.error(f"pdfplumber extraction failed: {str(e)}")
        logger.info("Attempting fallback to PyPDF2...")
        
        # Fallback to PyPDF2
        try:
            text = ""
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                logger.info(f"PyPDF2 opened PDF, pages: {len(pdf_reader.pages)}")
                for i, page in enumerate(pdf_reader.pages):
                    page_text = page.extract_text()
                    text += page_text + "\n"
                    logger.debug(f"PyPDF2 extracted from page {i+1}: {len(page_text)} characters")
            
            logger.info(f"PyPDF2 extraction completed. Total text length: {len(text)} characters")
            return text
            
        except Exception as e2:
            logger.error(f"PyPDF2 fallback also failed: {str(e2)}")
            raise HTTPException(500, detail="Could not extract text from PDF using any method")

async def process_statement_with_llm(raw_text: str) -> Dict:
    """Process bank statement text using OpenAI LLM with structured outputs - PERMANENT SOLUTION"""
    logger.info("Starting LLM processing with structured outputs...")
    logger.info(f"Input text length: {len(raw_text)} characters")
    
    # Check if API key is set
    api_key = HARDCODED_OPENAI_KEY
    if not api_key:
        logger.warning("OpenAI API key not set, returning mock data")
        return {
            "transactions": [{
                "date": "2023-04-01",
                "description": "Sample Transaction",
                "amount": -100.00,
                "category": "Food",
                "subcategory": "Groceries",
                "payment_method": "UPI",
                "type": "DEBIT"
            }],
            "insights": {
                "total_spend": -500.00,
                "total_credit": 1000.00,
                "top_categories": {"Food": -200, "Transportation": -150},
                "unusual_transactions": ["Mock data - API key not configured"],
                "patterns": ["Mock spending pattern"]
            }
        }
    
    try:
        # Handle large statements by chunking
        max_chars = 8000  # Conservative limit
        
        if len(raw_text) > max_chars:
            logger.warning(f"Large statement detected ({len(raw_text)} chars). Processing in chunks...")
            return await process_large_statement(raw_text)
        
        # Process normal-sized statements directly
        return await process_statement_chunk(raw_text)
        
    except Exception as e:
        logger.error(f"LLM processing error: {str(e)}")
        raise HTTPException(500, detail=f"LLM processing failed: {str(e)}")

async def process_statement_chunk(raw_text: str) -> Dict:
    """Process statement chunk using OpenAI's structured outputs - GUARANTEED VALID JSON"""
    logger.info(f"Processing chunk with structured outputs. Length: {len(raw_text)} characters")
    
    client = OpenAI(api_key=HARDCODED_OPENAI_KEY)
    
    try:
        system_prompt = """You are an expert financial data analyst. Extract ALL transactions from bank statements with intelligent categorization."""
        
        user_prompt = f"""
Extract EVERY transaction from this bank statement. Do not skip any entries.

BANK STATEMENT TEXT:
{raw_text}

For each transaction, extract:
- Date (YYYY-MM-DD format)
- Description (clean merchant name, remove IDs)
- Amount (negative for debits, positive for credits)
- Category (Food, Transportation, Entertainment, Shopping, Bills, Healthcare, Transfer, Income, Fees, Cash, Other)
- Subcategory (Groceries, Gas, Movies, Clothing, Utilities, Personal, Interest, Bank Fees, ATM Withdrawal, etc.)
- Payment_method (UPI, Cash, Debit_Card, Credit_Card, Net_Banking, Cheque, ATM, NEFT, RTGS, IMPS, Other)
- Type (DEBIT or CREDIT)

PAYMENT METHOD DETECTION:
- UPI: "UPI", "UPI/CR", "UPI/DR"
- Cash: "CASH DEPOSIT", "CASH WITHDRAWAL"
- Net_Banking: "INB", "INTERNET BANKING"
- Cheque: "CHQ", "CHEQUE"
- ATM: "ATM", "ATM CASH"
- NEFT/RTGS/IMPS: Look for these keywords
- Other: If unclear

Also provide insights:
- Total spending (sum of negative amounts)
- Total credits (sum of positive amounts)
- Top spending categories
- Unusual transactions
- Spending patterns
"""
        
        # Use structured outputs - PERMANENT SOLUTION (No more JSON parsing errors!)
        logger.info("Sending request to OpenAI with structured outputs...")
        try:
            completion = client.beta.chat.completions.parse(
                model="gpt-4o-2024-08-06",  # Required for structured outputs
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                response_format=StatementResponse,
                temperature=0.1,
                max_tokens=16000
            )
        except HTTPStatusError as http_err:
            status_code = http_err.response.status_code if http_err.response else None
            if status_code == 429:
                retry_after = http_err.response.headers.get("retry-after", "a few minutes") if http_err.response else "a few minutes"
                logger.warning(f"OpenAI rate limit hit. Retry-After: {retry_after}")
                raise HTTPException(429, detail=f"AI processing is temporarily rate limited. Please retry after {retry_after}.")
            logger.error(f"OpenAI request failed: {http_err}")
            raise HTTPException(502, detail="AI processing failed due to upstream error. Please retry shortly.")
        
        logger.info("Received structured response from OpenAI")
        
        # Extract parsed response - GUARANTEED to be valid!
        parsed_response = completion.choices[0].message.parsed
        
        if parsed_response is None:
            logger.error("OpenAI returned None for parsed response")
            raise HTTPException(500, detail="LLM returned empty response")
        
        # Convert Pydantic models to dict
        result = {
            "transactions": [txn.model_dump() for txn in parsed_response.transactions],
            "insights": parsed_response.insights.model_dump()
        }
        
        transactions_count = len(result["transactions"])
        logger.info(f"Successfully processed {transactions_count} transactions")
        
        return result
        
    except Exception as e:
        logger.error(f"Chunk processing error: {str(e)}")
        raise HTTPException(500, detail=f"Statement processing failed: {str(e)}")

async def process_large_statement(raw_text: str) -> Dict:
    """Process large statements by splitting into chunks"""
    logger.info("Processing large statement with smart chunking")
    
    lines = raw_text.split('\n')
    
    # Extract header
    header_lines = []
    transaction_start_idx = 0
    
    for i, line in enumerate(lines[:100]):
        if any(keyword in line.lower() for keyword in ['account', 'statement', 'balance', 'date', 'branch']):
            header_lines.append(line)
        if any(keyword in line.lower() for keyword in ['txn date', 'transaction', 'ref no', 'debit', 'credit']):
            transaction_start_idx = i
            header_lines.append(line)
            break
    
    header_text = '\n'.join(header_lines)
    logger.info(f"Extracted header: {len(header_text)} chars")
    
    # Find transaction lines
    transaction_lines = []
    for i in range(transaction_start_idx + 1, len(lines)):
        line = lines[i].strip()
        if not line:
            continue
        
        has_date = any(pattern in line for pattern in ['2023', '2024', '2022', '2021', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])
        has_amount = any(char.isdigit() for char in line) and ('.' in line or ',' in line)
        
        if has_date or has_amount:
            transaction_lines.append(line)
    
    logger.info(f"Found {len(transaction_lines)} transaction lines")
    
    # Create chunks
    transaction_chunks = []
    current_chunk = []
    current_chunk_size = len(header_text)
    max_chunk_chars = 6000
    
    for line in transaction_lines:
        line_size = len(line) + 1
        
        if current_chunk_size + line_size > max_chunk_chars and current_chunk:
            chunk_text = header_text + '\n\n' + '\n'.join(current_chunk)
            transaction_chunks.append(chunk_text)
            logger.info(f"Created chunk: {len(current_chunk)} lines, {len(chunk_text)} chars")
            current_chunk = []
            current_chunk_size = len(header_text)
        
        current_chunk.append(line)
        current_chunk_size += line_size
    
    if current_chunk:
        chunk_text = header_text + '\n\n' + '\n'.join(current_chunk)
        transaction_chunks.append(chunk_text)
    
    logger.info(f"Split into {len(transaction_chunks)} chunks")
    
    # Process each chunk
    all_transactions = []
    all_insights = {}
    
    for i, chunk in enumerate(transaction_chunks):
        logger.info(f"Processing chunk {i+1}/{len(transaction_chunks)}")
        try:
            chunk_result = await process_statement_chunk(chunk)
            all_transactions.extend(chunk_result.get('transactions', []))
            
            if i == 0:
                all_insights = chunk_result.get('insights', {})
                
        except Exception as e:
            logger.error(f"Failed to process chunk {i+1}: {str(e)}")
            continue
    
    # Calculate final insights
    if all_transactions:
        total_spend = sum(t['amount'] for t in all_transactions if t['amount'] < 0)
        total_credit = sum(t['amount'] for t in all_transactions if t['amount'] > 0)
        
        categories = {}
        for t in all_transactions:
            cat = t.get('category', 'Other')
            categories[cat] = categories.get(cat, 0) + (t['amount'] if t['amount'] < 0 else 0)
        
        all_insights.update({
            'total_spend': total_spend,
            'total_credit': total_credit,
            'top_categories': dict(sorted(categories.items(), key=lambda x: x[1])[:5]),
            'patterns': [f"Processed {len(all_transactions)} transactions from large statement"]
        })
    
    # Remove duplicates
    unique_transactions = []
    seen_transactions = set()
    
    for txn in all_transactions:
        signature = f"{txn.get('date', '')}-{txn.get('amount', 0)}-{txn.get('description', '')[:20]}"
        if signature not in seen_transactions:
            seen_transactions.add(signature)
            unique_transactions.append(txn)
    
    logger.info(f"Final count: {len(unique_transactions)} unique transactions")
    
    return {
        'transactions': unique_transactions,
        'insights': all_insights
    }

router = APIRouter(prefix="/api/statements", tags=["Bank Statements"])

@router.post("/upload")
async def upload_statement(file: UploadFile = File(...)):
    """
    Upload and process bank statement using structured outputs (PERMANENT SOLUTION)
    """
    logger.info(f"Received file upload: {file.filename}")
    
    try:
        ext = file.filename.split('.')[-1].lower()
        
        if ext not in SUPPORTED_FORMATS:
            raise HTTPException(400, detail=f"Unsupported format. Supported: {list(SUPPORTED_FORMATS.keys())}")

        with tempfile.NamedTemporaryFile(delete=False, suffix=f".{ext}") as temp:
            content = await file.read()
            temp.write(content)
            temp_path = temp.name

        try:
            if ext == 'pdf':
                raw_text = await extract_text_from_pdf(temp_path)
            else:
                import pandas as pd
                if ext == 'csv':
                    df = pd.read_csv(temp_path)
                else:
                    df = pd.read_excel(temp_path)
                raw_text = df.to_string()

            result = await process_statement_with_llm(raw_text)
            
            return JSONResponse({
                "success": True,
                "file_type": ext,
                "transactions_count": len(result.get("transactions", [])),
                "transactions": result.get("transactions", []),
                "insights": result.get("insights", {}),
                "raw_text_preview": raw_text[:500] + "..." if len(raw_text) > 500 else raw_text
            })
            
        finally:
            os.unlink(temp_path)
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}", exc_info=True)
        raise HTTPException(500, detail=f"Statement processing failed: {str(e)}")
