# Rent Tracker Web Application

A fully responsive Rent Management Web Application for managing multiple apartments and rent collection for each room.

## Tech Stack

### Frontend
- React 18
- Tailwind CSS
- React Router
- Axios

### Backend
- Node.js + Express
- PostgreSQL
- JWT Authentication
- Multer (Image Uploads)
- Node-cron (Monthly Reset)

## Features

- User authentication with JWT (register/login)
- Apartment management with image uploads
- Room management per apartment
- Monthly payment tracking with automatic reset
- Payment recording with calendar date picker
- Revenue tracking (daily and monthly)
- Mobile-responsive design
- Monthly revenue filter by month/year

## Project Structure

```
rent-calculator/
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── index.js
│   ├── db.js
│   ├── cron.js
│   ├── migrations.sql
│   ├── uploads/            (runtime)
│   ├── middleware/
│   │   └── auth.js
│   └── routes/
│       ├── auth.js
│       ├── apartments.js
│       └── rent.js
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── index.css
        ├── api.js
        ├── App.jsx
        └── components/
            ├── auth/
            │   ├── Login.jsx
            │   └── Register.jsx
            ├── apartments/
            │   ├── ApartmentList.jsx
            │   └── AddApartment.jsx
            └── rent/
                ├── RentPage.jsx
                ├── AddRoom.jsx
                └── PaymentModal.jsx
```

## Setup Instructions

### Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher) with trust authentication enabled locally
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Or create it manually with:
   ```env
   DATABASE_URL=postgresql://localhost:5432/rentdb
   JWT_SECRET=your-secret-key-change-this-in-production
   PORT=4000
   ```

4. Set up PostgreSQL database:
   ```bash
   # Create database (trust authentication - no password needed)
   createdb rentdb
   
   # Run migrations
   psql -d rentdb -f migrations.sql
   ```
   
   **Note:** For trust authentication, ensure your `pg_hba.conf` has:
   ```
   local   all             all                                     trust
   host    all             all             127.0.0.1/32            trust
   ```

5. Create the uploads directory:
   ```bash
   mkdir uploads
   ```

6. Start the server:
   ```bash
   # Development mode (with nodemon)
   npm run dev
   
   # Production mode
   npm start
   ```
   
   The backend server will run at `http://localhost:4000`

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```
   
   The frontend will run at `http://localhost:5173`

## Database Schema

### users
- id (SERIAL PRIMARY KEY)
- name (TEXT)
- email (TEXT UNIQUE)
- password_hash (TEXT)
- created_at (TIMESTAMP)

### apartments
- id (SERIAL PRIMARY KEY)
- name (TEXT)
- address (TEXT)
- image_url (TEXT)
- user_id (INTEGER FK → users.id)
- created_at (TIMESTAMP)

### rooms
- id (SERIAL PRIMARY KEY)
- apartment_id (INTEGER FK → apartments.id)
- room_no (TEXT)
- occupant_name (TEXT)
- monthly_rent (NUMERIC)
- created_at (TIMESTAMP)

### payments
- id (SERIAL PRIMARY KEY)
- room_id (INTEGER FK → rooms.id)
- month (INTEGER 1-12)
- year (INTEGER)
- paid_status (BOOLEAN)
- amount_paid (NUMERIC)
- payment_method (TEXT)
- paid_to (TEXT)
- paid_date (DATE)
- balance (NUMERIC)
- previous_month_due (NUMERIC)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
- UNIQUE(room_id, month, year)

## API Endpoints

### Auth
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login and get JWT token

### Apartments
- `GET /api/apartments` - Get all apartments (requires auth)
- `POST /api/apartments` - Create new apartment (requires auth, multipart form)

### Rooms
- `POST /api/apartments/:id/rooms` - Create room (requires auth)
- `GET /api/apartments/:id/rooms` - Get rooms with current month payment (requires auth)
- `PUT /api/rooms/:roomId` - Update room details (requires auth)

### Payments
- `GET /api/rooms/:roomId/payments` - Get payment history for a room (requires auth)
- `POST /api/payments/:paymentId/pay` - Record a payment (requires auth)

### Revenue
- `GET /api/revenue/daily` - Get daily revenue (requires auth)
- `GET /api/revenue/monthly?month=X&year=YYYY` - Get monthly revenue (requires auth)

## Monthly Logic

A cron job runs daily at 00:05 to:
- Check all rooms for missing payment records for the current month
- Create payment records for rooms that don't have one
- Reset paid_status to false (Unpaid) for new month
- Carry forward previous month's unpaid balance

**Balance Calculation:**
- `balance = (previous_month_due + monthly_rent) - amount_paid`
- `paid_status = true` if `balance <= 0`, else `false`

## Testing Steps

1. **Register a new user:**
   - Navigate to `/register`
   - Fill in name (optional), email, and password
   - Submit the form
   - You'll be redirected to the login page

2. **Login:**
   - Enter your email and password
   - After successful login, you'll be redirected to the apartment list

3. **Add an Apartment:**
   - If no apartments exist, the "Add House Details" form will be shown
   - Fill in apartment name, address, and optionally upload an image
   - The apartment card will appear with the uploaded image

4. **Navigate to Rent Dashboard:**
   - Click on an apartment card or "Open" button
   - You'll see the Rent Dashboard

5. **Add Rooms:**
   - Fill in the "Add Room" form (Room Number, Occupant Name, Monthly Rent Amount)
   - The room will appear in the table
   - A payment record for the current month will be automatically created

6. **Record a Payment:**
   - Click "Pay Now" button next to a room
   - Enter payment amount, method, paid to, and select payment date from calendar
   - Submit the payment
   - The balance and paid status will update accordingly

7. **View Revenue:**
   - Monthly Revenue shows in navbar with month/year selector
   - Daily Revenue shows payments collected today
   - All amounts displayed in ₹ (rupees)

## Cron Job

The cron job is scheduled to run daily at 00:05. It:
- Checks all rooms for missing payment records for the current month
- Creates payment records for rooms that don't have one
- Carries forward the previous month's balance if unpaid
- Resets paid_status to false for new month

To test the cron job immediately during development, you can:
1. Modify the cron schedule in `backend/cron.js` to run more frequently
2. Manually trigger the cron function by calling it in your code

## Security Notes

- Passwords are hashed using bcrypt
- JWT tokens are used for authentication
- Prepared statements are used to prevent SQL injection
- Image uploads are stored locally (consider using S3 for production)
- JWT_SECRET should be kept secret and not committed to version control

## Production Considerations

- Use environment variables for all sensitive configuration
- Implement rate limiting
- Use httpOnly cookies instead of localStorage for JWT tokens
- Store images in cloud storage (S3, Cloudinary, etc.)
- Add input validation and sanitization
- Implement proper error logging
- Set up database backups
- Use HTTPS in production
- Configure CORS properly for your domain

## License

This project is provided as-is for demonstration purposes.

