# Expense Tracker App









































































































































































# Daily Expense Tracker

A web-based application to track, categorize, and analyze your daily expenses with automatic categorization and visual statistics.

## Features

- ✅ Add, view, and delete expenses
- 🤖 Automatic expense categorization based on description
- 📊 Visual statistics with charts
- 🏷️ Category and subcategory classification
- 📅 Date range filtering
- 💾 SQLite database for data persistence
- 📱 Responsive design for mobile and desktop

## Categories

The app automatically categorizes expenses into:
- **Food**: Groceries, dining out, coffee, snacks
- **Transportation**: Uber, taxi, fuel, parking
- **Shopping**: Clothes, electronics, personal care
- **Entertainment**: Movies, games, streaming services
- **Bills**: Rent, utilities, internet, phone
- **Health**: Medical, pharmacy, gym, fitness
- **Education**: Books, courses, tuition
- **Other**: Miscellaneous expenses

## Installation

1. Install Python 3.7 or higher

2. Install required packages:
```bash
pip install -r requirements.txt
```

## Running the Application

1. Start the Flask server:
```bash
python app.py
```

2. Open your browser and navigate to:
```
http://localhost:5000
```

## Usage

### Adding an Expense
1. Fill in the description (e.g., "Lunch at McDonald's")
2. Enter the amount
3. Select the date (defaults to today)
4. Optionally select a category and subcategory (or leave blank for auto-categorization)
5. Click "Add Expense"

### Viewing Statistics
- View total expenses
- See expenses breakdown by category in a pie chart
- Filter by date range to analyze specific periods

### Managing Expenses
- View all expenses in the "Recent Expenses" section
- Delete expenses by clicking the "Delete" button

## API Endpoints

- `GET /` - Main application page
- `GET /api/expenses` - Get all expenses
- `POST /api/expenses` - Add new expense
- `DELETE /api/expenses/<id>` - Delete expense
- `PUT /api/expenses/<id>` - Update expense
- `GET /api/statistics` - Get expense statistics
- `GET /api/categories` - Get available categories

## Database

The application uses SQLite database (`expenses.db`) which is automatically created on first run.

## Project Structure

```
account_project/
├── app.py                 # Flask backend application
├── requirements.txt       # Python dependencies
├── README.md             # This file
├── expenses.db           # SQLite database (created automatically)
├── templates/
│   └── index.html        # Main HTML template
└── static/
    ├── style.css         # CSS styles
    └── script.js         # JavaScript frontend logic
```

## Future Enhancements

- Export expenses to CSV/Excel
- Budget setting and alerts
- Monthly/yearly reports
- Receipt image uploads
- Multi-user support with authentication
- Mobile app version

## Technologies Used

- **Backend**: Python, Flask
- **Frontend**: HTML5, CSS3, JavaScript
- **Database**: SQLite
- **Charts**: Chart.js
- **Design**: Responsive CSS Grid/Flexbox

## License

Free to use for personal and commercial purposes.
