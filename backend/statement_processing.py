from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
import tempfile
import os
import json
from openai import OpenAI
from httpx import HTTPStatusError
from typing import Dict
import logging
from config import get_settings
import PyPDF2
import pdfplumber

settings = get_settings()

# Configure logging
logger = logging.getLogger(__name__)

# Supported file formats
SUPPORTED_FORMATS = {
    'csv': 'text/csv',
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'xls': 'application/vnd.ms-excel',
    'pdf': 'application/pdf'
}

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
    """Process bank statement text using OpenAI LLM for parsing and categorization."""
    logger.info("Starting LLM processing...")
    logger.info(f"Starting LLM processing. Input text length: {len(raw_text)} characters")
    
    # Check if API key is set
    api_key = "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"
    if not api_key or api_key == "your-openai-api-key-here":
        logger.warning("OpenAI API key not set, returning mock data")
        return {
            "transactions": [
                {
                    "date": "2023-04-01",
                    "description": "Sample Transaction",
                    "amount": -100.00,
                    "category": "Food",
                    "subcategory": "Groceries",
                    "payment_method": "UPI",
                    "type": "DEBIT"
                }
            ],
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
        max_chars = 12000  # Conservative limit for better JSON completion
        original_length = len(raw_text)
        
        if len(raw_text) > max_chars:
            logger.warning(f"Large statement detected ({original_length} chars). Processing in chunks...")
            return await process_large_statement(raw_text)
        
        # Process normal-sized statements directly
        return await process_statement_chunk(raw_text)
        
    except Exception as e:
        logger.error(f"LLM processing error: {str(e)}")
        raise HTTPException(500, detail="LLM processing failed")

async def process_statement_chunk(raw_text: str) -> Dict:
    """Send raw statement text to LLM for parsing AND categorization"""
    logger.info(f"Starting LLM processing. Input text length: {len(raw_text)} characters")
    
    # Initialize OpenAI client with API key from settings
    client = OpenAI(
  api_key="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"
)
    logger.info("OpenAI client initialized successfully")
    
    try:
        system_prompt = """You are an expert financial data analyst. Your task is to parse bank statements and extract transaction data with intelligent categorization. Always return valid JSON only."""
        
        user_prompt = f"""
CRITICAL: Extract EVERY SINGLE transaction from this bank statement. Do not skip any entries.

BANK STATEMENT TEXT:
{raw_text}

INSTRUCTIONS:
1. Scan the ENTIRE text for ALL transaction entries
2. Look for patterns like: dates, amounts, UPI transfers, cash deposits, debits, credits
3. Extract EVERY transaction with:
   - Date (convert to YYYY-MM-DD format)
   - Description/Merchant name (clean up UPI IDs, reference numbers)
   - Amount (negative for debits/outgoing, positive for credits/incoming)
   - Category (Food, Transportation, Entertainment, Shopping, Bills, Healthcare, Transfer, etc.)
   - Subcategory (Groceries, Gas, Movies, Clothing, Utilities, Personal, etc.)
   - Payment_method (UPI, Cash, Debit_Card, Credit_Card, Net_Banking, Cheque, ATM, NEFT, RTGS, IMPS, Other)
   - Type (DEBIT or CREDIT)

PAYMENT METHOD DETECTION:
- UPI: Look for "UPI", "UPI/CR", "UPI/DR", merchant UPI IDs
- Cash: "CASH DEPOSIT", "CASH WITHDRAWAL", "ATM CASH"
- Debit_Card: "DEBIT CARD", "POS", "OTHPOS", card transactions
- Credit_Card: "CREDIT CARD", "CC", credit card payments
- Net_Banking: "INB", "INTERNET BANKING", "ONLINE"
- Cheque: "CHQ", "CHEQUE", cheque numbers
- ATM: "ATM", "ATM CASH", ATM withdrawals
- NEFT: "NEFT", "NEFT*", bank transfers
- RTGS: "RTGS", real-time transfers
- IMPS: "IMPS", immediate transfers
- Other: If payment method unclear

IMPORTANT: 
- Include ALL entries, even small amounts
- Don't skip duplicate-looking transactions
- Process multi-line transactions as single entries
- Convert all dates to YYYY-MM-DD format
- Analyze transaction description to determine payment method

2. Financial insights:
   - Total spending (sum of negative amounts)
   - Total credits (sum of positive amounts)
   - Top spending categories
   - Unusual or large transactions
   - Spending patterns observed

RETURN ONLY THIS JSON FORMAT:
{{
    "transactions": [
        {{
            "date": "2024-01-15",
            "description": "WALMART SUPERCENTER",
            "amount": -45.67,
            "category": "Food",
            "subcategory": "Groceries",
            "payment_method": "Debit_Card",
            "type": "DEBIT"
        }}
    ],
    "insights": {{
        "total_spend": -1234.56,
        "total_credit": 2000.00,
        "top_categories": {{"Food": -400, "Transportation": -200}},
        "unusual_transactions": ["Large cash withdrawal of $500"],
        "patterns": ["High weekend spending", "Regular monthly salary"]
    }}
}}
"""
        
        # Create chat completion using current OpenAI API
        logger.info("Sending request to OpenAI API...")
        try:
            response = client.chat.completions.create(
                model="gpt-4o-mini",  # Use cost-effective model
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.1,  # Low temperature for consistency
                max_tokens=4000,
                response_format={"type": "json_object"}  # Ensure JSON response
            )
        except HTTPStatusError as http_err:
            _raise_user_friendly_llm_error(http_err)
        
        logger.info("Received response from OpenAI API")
        
        # Extract and parse JSON response
        response_text = response.choices[0].message.content
        logger.info(f"Response text length: {len(response_text)} characters")
        logger.debug(f"Raw response: {response_text[:500]}...")  # Log first 500 chars
        
        result = await _parse_or_repair_json(client, response_text)
        logger.info("Successfully parsed JSON response")
        
        # Validate required fields exist
        if "transactions" not in result:
            result["transactions"] = []
            logger.warning("No transactions found in response, added empty array")
        if "insights" not in result:
            result["insights"] = {}
            logger.warning("No insights found in response, added empty object")
        
        transactions_count = len(result.get("transactions", []))
        logger.info(f"LLM processing completed successfully. Found {transactions_count} transactions")
        
        return result
        
    except json.JSONDecodeError as e:
        logger.error(f"JSON parsing error: {str(e)}")
        raise HTTPException(500, detail="LLM returned invalid JSON")
    except Exception as e:
        logger.error(f"LLM processing error: {str(e)}")
        raise HTTPException(500, detail="LLM processing failed")


async def _parse_or_repair_json(client: OpenAI, payload: str) -> Dict:
    try:
        return json.loads(payload)
    except json.JSONDecodeError as original_error:
        logger.warning(f"Primary JSON parse failed, attempting repair: {original_error}")
        repair_prompt = f"""
The following text is supposed to be valid JSON for a finance statement extraction but is malformed.
Return ONLY corrected JSON, no commentary.

---
{payload}
---
"""
        try:
            repair_response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You fix JSON serialization issues. Output strictly JSON."},
                    {"role": "user", "content": repair_prompt}
                ],
                temperature=0,
                max_tokens=2000
            )
            repaired_text = repair_response.choices[0].message.content
            logger.debug(f"Repaired JSON payload: {repaired_text[:500]}...")
            return json.loads(repaired_text)
        except HTTPStatusError as http_err:
            _raise_user_friendly_llm_error(http_err)
        except Exception as repair_error:
            logger.error(f"JSON repair attempt failed: {repair_error}")
            raise HTTPException(500, detail="LLM returned invalid JSON")


def _raise_user_friendly_llm_error(error: HTTPStatusError):
    status_code = error.response.status_code if error.response else None
    if status_code == 429:
        retry_after = error.response.headers.get("retry-after", "a few minutes") if error.response else "a few minutes"
        logger.warning(f"OpenAI rate limit hit. Retry-After: {retry_after}")
        raise HTTPException(429, detail=f"AI processing is temporarily rate limited. Please retry after {retry_after}.")
    logger.error(f"OpenAI request failed: {error}")
    raise HTTPException(502, detail="AI processing failed due to upstream error. Please retry shortly.")

async def process_large_statement(raw_text: str) -> Dict:
    """Process large bank statements by splitting into transaction-aware chunks."""
    logger.info("Processing large statement with smart transaction-aware chunking")
    
    lines = raw_text.split('\n')
    
    # Extract header information (account details, etc.)
    header_lines = []
    transaction_start_idx = 0
    
    for i, line in enumerate(lines[:100]):  # Check first 100 lines for header
        if any(keyword in line.lower() for keyword in ['account', 'statement', 'balance', 'date', 'branch', 'cif', 'ifsc']):
            header_lines.append(line)
        # Look for transaction table headers
        if any(keyword in line.lower() for keyword in ['txn date', 'transaction', 'ref no', 'debit', 'credit', 'value date']):
            transaction_start_idx = i
            header_lines.append(line)  # Include table header
            break
    
    header_text = '\n'.join(header_lines)
    logger.info(f"Extracted header: {len(header_text)} characters, transactions start at line {transaction_start_idx}")
    
    # Find transaction lines (lines with dates, amounts, etc.)
    transaction_lines = []
    for i in range(transaction_start_idx + 1, len(lines)):
        line = lines[i].strip()
        if not line:
            continue
            
        # Check if line looks like a transaction (has date pattern or amount pattern)
        has_date = any(pattern in line for pattern in ['2023', '2024', '2022', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])
        has_amount = any(char.isdigit() for char in line) and ('.' in line or ',' in line)
        has_transaction_keywords = any(keyword in line.lower() for keyword in ['transfer', 'upi', 'debit', 'credit', 'cash', 'atm', 'pos'])
        
        if has_date or has_amount or has_transaction_keywords:
            transaction_lines.append(line)
    
    logger.info(f"Found {len(transaction_lines)} potential transaction lines")
    
    # Create smart chunks - group transactions to avoid breaking them
    transaction_chunks = []
    current_chunk = []
    current_chunk_size = len(header_text)
    max_chunk_chars = 8000  # Smaller chunks for better processing
    
    for line in transaction_lines:
        line_size = len(line) + 1  # +1 for newline
        
        # If adding this line would exceed limit, save current chunk
        if current_chunk_size + line_size > max_chunk_chars and current_chunk:
            chunk_text = header_text + '\n\n' + '\n'.join(current_chunk)
            transaction_chunks.append(chunk_text)
            logger.info(f"Created chunk with {len(current_chunk)} transaction lines ({len(chunk_text)} chars)")
            current_chunk = []
            current_chunk_size = len(header_text)
        
        current_chunk.append(line)
        current_chunk_size += line_size
    
    # Add final chunk
    if current_chunk:
        chunk_text = header_text + '\n\n' + '\n'.join(current_chunk)
        transaction_chunks.append(chunk_text)
        logger.info(f"Created final chunk with {len(current_chunk)} transaction lines ({len(chunk_text)} chars)")
    
    logger.info(f"Split statement into {len(transaction_chunks)} transaction-aware chunks")
    
    # Process each chunk
    all_transactions = []
    all_insights = {}
    
    for i, chunk in enumerate(transaction_chunks):
        logger.info(f"Processing chunk {i+1}/{len(transaction_chunks)} ({len(chunk)} chars)")
        try:
            chunk_result = await process_statement_chunk(chunk)
            chunk_transactions = chunk_result.get('transactions', [])
            all_transactions.extend(chunk_transactions)
            
            logger.info(f"Chunk {i+1} processed: {len(chunk_transactions)} transactions found")
            
            # Merge insights from first chunk (most complete)
            if i == 0:
                all_insights = chunk_result.get('insights', {})
                
        except Exception as e:
            logger.error(f"Failed to process chunk {i+1}: {str(e)}")
            # Continue processing other chunks even if one fails
            continue
    
    # Calculate final insights
    if all_transactions:
        total_spend = sum(t['amount'] for t in all_transactions if t['amount'] < 0)
        total_credit = sum(t['amount'] for t in all_transactions if t['amount'] > 0)
        
        # Count categories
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
    
    # Remove potential duplicates (transactions that might appear in multiple chunks)
    unique_transactions = []
    seen_transactions = set()
    
    for txn in all_transactions:
        # Create a signature for each transaction
        signature = f"{txn.get('date', '')}-{txn.get('amount', 0)}-{txn.get('description', '')[:20]}"
        if signature not in seen_transactions:
            seen_transactions.add(signature)
            unique_transactions.append(txn)
        else:
            logger.debug(f"Removed duplicate transaction: {signature}")
    
    duplicates_removed = len(all_transactions) - len(unique_transactions)
    if duplicates_removed > 0:
        logger.info(f"Removed {duplicates_removed} duplicate transactions")
    
    logger.info(f"Large statement processing completed. Final count: {len(unique_transactions)} unique transactions")
    
    return {
        'transactions': unique_transactions,
        'insights': all_insights
    }

router = APIRouter(prefix="/api/statements", tags=["Bank Statements"])

@router.post("/upload")
async def upload_statement(file: UploadFile = File(...)):
    """
    Upload and process bank statement:
    1. Extract text from PDF/CSV/XLSX
    2. Send raw text to LLM for parsing AND categorization
    3. Return structured transactions and insights
    """
    logger.info(f"Received file upload: {file.filename}, size: {file.size} bytes")
    
    try:
        # Check file format
        ext = file.filename.split('.')[-1].lower()
        logger.info(f"File extension detected: {ext}")
        
        if ext not in SUPPORTED_FORMATS:
            logger.error(f"Unsupported file format: {ext}")
            raise HTTPException(400, detail=f"Unsupported file format. Supported: {list(SUPPORTED_FORMATS.keys())}")

        # Save uploaded file temporarily
        logger.info("Saving file temporarily...")
        with tempfile.NamedTemporaryFile(delete=False, suffix=f".{ext}") as temp:
            content = await file.read()
            temp.write(content)
            temp_path = temp.name
            logger.info(f"File saved to: {temp_path}, size: {len(content)} bytes")

        try:
            # Extract text based on file type
            logger.info(f"Extracting text from {ext} file...")
            if ext == 'pdf':
                raw_text = await extract_text_from_pdf(temp_path)
            else:
                # For CSV/XLSX, read and convert to text
                import pandas as pd
                logger.info(f"Reading {ext} file with pandas...")
                if ext == 'csv':
                    df = pd.read_csv(temp_path)
                else:  # xlsx, xls
                    df = pd.read_excel(temp_path)
                raw_text = df.to_string()
                logger.info(f"Converted {ext} to text, length: {len(raw_text)} characters")

            # Process with LLM
            logger.info("Starting LLM processing...")
            result = await process_statement_with_llm(raw_text)
            
            transactions_count = len(result.get("transactions", []))
            logger.info(f"Upload processing completed successfully. Returning {transactions_count} transactions")
            
            return JSONResponse({
                "success": True,
                "file_type": ext,
                "transactions_count": transactions_count,
                "transactions": result.get("transactions", []),
                "insights": result.get("insights", {}),
                "raw_text_preview": raw_text[:500] + "..." if len(raw_text) > 500 else raw_text
            })
            
        finally:
            # Clean up temp file
            logger.info(f"Cleaning up temporary file: {temp_path}")
            os.unlink(temp_path)
            
    except HTTPException as he:
        logger.error(f"HTTP Exception: {he.detail}")
        raise
    except Exception as e:
        logger.error(f"Unexpected error in statement processing: {str(e)}", exc_info=True)
        raise HTTPException(500, detail=f"Statement processing failed: {str(e)}")
