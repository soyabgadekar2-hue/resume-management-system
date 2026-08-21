# Resume Management System

A full-stack application that allows users to register, log in, upload PDFs/DOC/DOCX resumes, and view or download their own files. Admin users can review all uploaded resumes, download selected resumes as a ZIP, and manage the platform.

## Features

- User registration and login with JWT authentication
- Password hashing with bcrypt
- Role-based access control with user/admin roles
- Resume upload using multipart/form-data with file validation
- Store uploaded files in the backend/resumes folder
- Save resume metadata in MySQL
- User-only access to their own resume records
- Admin dashboard with user and resume management
- Admin ZIP download of multiple selected resumes
- Centralized error handling and secure headers
- Responsive React frontend with protected routes

## Tech Stack

Backend:
- Node.js
- Express.js
- MySQL
- mysql2
- JWT
- bcrypt
- Multer
- Archiver
- dotenv
- Helmet
- express-rate-limit
- express-validator
- Morgan
- UUID

Frontend:
- React
- Vite
- React Router
- Axios

## Project Structure

resume-management-system/
├── backend/
│   ├── resumes/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   │   ├── adminController.js
│   │   │   ├── authController.js
│   │   │   └── resumeController.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorMiddleware.js
│   │   │   ├── roleMiddleware.js
│   │   │   ├── uploadMiddleware.js
│   │   │   └── validationMiddleware.js
│   │   ├── routes/
│   │   │   ├── adminRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   └── resumeRoutes.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── resumeService.js
│   │   │   └── zipService.js
│   │   ├── utils/
│   │   │   ├── fileUtils.js
│   │   │   └── jwt.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── sql/
│       └── schema.sql
├── frontend/
│   ├── src/
│   ├── public/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md

## Prerequisites

Before running this project, install:

- Node.js 18 or newer
- npm
- MySQL Server
- Git
- Postman (for API testing)

## Installation

1. Clone the repository.
2. Open the project in VS Code.
3. Create your MySQL database.
4. Copy backend/.env.example to backend/.env and fill in your values.
5. Install backend dependencies:
   cd backend
   npm install
6. Install frontend dependencies:
   cd ../frontend
   npm install

## Environment Variables

Create backend/.env using values like this:

PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=resume_management
JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=1h
MAX_FILE_SIZE=5242880

## MySQL Setup

Open MySQL Workbench or a terminal and run:

CREATE DATABASE resume_management;

Then import:

mysql -u root -p resume_management < backend/sql/schema.sql

The schema creates:
- users table with unique email values
- resumes table linked to users by user_id
- indexes for faster queries
- foreign key relationship between resumes.user_id and users.id

## Database Schema

Users:
- id
- name
- email
- password
- role
- created_at
- updated_at

Resumes:
- id
- user_id
- original_name
- stored_name
- file_path
- file_type
- file_size
- uploaded_at

## Start Backend

cd backend
npm install
npm run dev

The API runs at:
http://localhost:5000/api

## Start Frontend

cd frontend
npm install
npm run dev

The app runs at:
http://localhost:5173

## API Endpoints

Auth:
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout

User Resume APIs:
- POST /api/resumes
- GET /api/resumes/my
- GET /api/resumes/:id
- GET /api/resumes/:id/download
- DELETE /api/resumes/:id

Admin APIs:
- GET /api/admin/users
- GET /api/admin/resumes
- GET /api/admin/resumes/:id
- GET /api/admin/resumes/:id/download
- DELETE /api/admin/resumes/:id
- POST /api/admin/resumes/zip

## Authentication

This app uses JWT bearer tokens.

Flow:
1. User logs in with email and password.
2. Backend checks the password using bcrypt.
3. Server generates a JWT containing only userId and role.
4. Frontend stores the token locally.
5. Protected routes send Authorization: Bearer <token>.
6. Backend verifies token and attaches user information to the request.

Logout behavior:
- The server confirms the request and the client should discard the token.
- This is a practical short-lived access token setup.
- JWT revocation is not done here because the app uses short-lived tokens and no refresh-token system.

## Resume Upload

Upload endpoint:
- POST /api/resumes

Headers:
- Authorization: Bearer <token>
- Content-Type: multipart/form-data

Form field name:
- resume

Allowed types:
- .pdf
- .doc
- .docx

Uploaded files are saved to:
backend/resumes/

The server stores:
- original filename in MySQL
- unique generated file name on disk
- file path and metadata in the resumes table

## Admin Functionality

Admin credentials must be created in the users table with role = 'admin'.

Example SQL:

INSERT INTO users (id, name, email, password, role)
VALUES (UUID(), 'Admin User', 'admin@example.com', '$2b$10$...', 'admin');

An admin can:
- view all users
- view all resume records
- download a single resume
- delete resumes
- select multiple resumes and download them as a zip file

## ZIP Functionality

Admin uploads can be zipped with:

POST /api/admin/resumes/zip

Request body:

{
  "resumeIds": ["id-1", "id-2", "id-3"]
}

The server validates the IDs, loads the files, and streams them into a ZIP archive.

## Security Considerations

- Passwords are never stored in plain text
- JWT secret is stored in .env
- Database credentials are stored in .env
- File uploads are validated by extension and MIME type
- Large files are rejected using limits
- Direct folder exposure is avoided
- Authorization checks ensure users only access their own files
- Helmet adds secure HTTP headers
- Rate limiting protects the API
- SQL is parameterized to avoid injection

## Git Workflow

Initialize git if needed:

git init
git add .
git commit -m "Initial resume management system"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main

## Postman Testing

### Register

Method: POST
URL: http://localhost:5000/api/auth/register
Headers: Content-Type: application/json
Body:
{
  "name": "User Name",
  "email": "user@example.com",
  "password": "Password123"
}
Expected status: 201

### Login

Method: POST
URL: http://localhost:5000/api/auth/login
Headers: Content-Type: application/json
Body:
{
  "email": "user@example.com",
  "password": "Password123"
}
Expected status: 200

Save the returned token as a Bearer token for later requests.

### Upload Resume

Method: POST
URL: http://localhost:5000/api/resumes
Headers:
- Authorization: Bearer <token>
- Content-Type: multipart/form-data
Body:
- form-data
- key: resume
- value: choose a .pdf/.doc/.docx file
Expected status: 201

The upload works because the client sends binary file data in form-data. Express receives the file through Multer, validates it, and stores it on disk.

### Get My Resumes

Method: GET
URL: http://localhost:5000/api/resumes/my
Headers: Authorization: Bearer <token>
Expected status: 200

### Download Resume

Method: GET
URL: http://localhost:5000/api/resumes/:id/download
Headers: Authorization: Bearer <token>
Expected status: 200

### Admin Users

Method: GET
URL: http://localhost:5000/api/admin/users
Headers: Authorization: Bearer <admin-token>
Expected status: 200

### Admin ZIP

Method: POST
URL: http://localhost:5000/api/admin/resumes/zip
Headers:
- Authorization: Bearer <admin-token>
- Content-Type: application/json
Body:
{
  "resumeIds": ["resume-id-1", "resume-id-2"]
}
Expected status: 200 and a ZIP file response.

## Troubleshooting

### MySQL connection error

Check that MySQL is running and that .env values match your local installation.

### JWT errors

Verify that the JWT secret exists in backend/.env and that the Authorization header uses Bearer <token>.

### Upload fails

Make sure the file is a valid PDF, DOC, or DOCX file and smaller than the configured limit.

### File not found on download

Check that the file exists in backend/resumes and that the database row still exists.

### Admin access denied

Confirm that the user record has role = 'admin'.

## Beginner Notes

### authMiddleware.js

Purpose:
This file checks whether a user is logged in before allowing access to protected routes.

Why it exists:
Without it, anyone could send requests without proving who they are.

Flow:
1. The client sends Authorization: Bearer <token>.
2. This middleware reads the header.
3. It verifies the JWT signature and expiration.
4. It reads the user from the database.
5. It attaches req.user so downstream code knows who is making the request.

Important logic:
- It looks for the Authorization header.
- It splits the token from the Bearer prefix.
- It calls jwt.verify to validate the token.
- It loads the user from the users table.
- It sets req.user = { id, name, email, role }.

This is used before protected routes like user resume APIs and admin APIs.

### uploadMiddleware.js

Purpose:
This middleware accepts uploaded files and checks that they are valid resume files.

Why it exists:
The server should not trust the client file extension or MIME type.

Flow:
1. The client sends a request with multipart/form-data.
2. Multer reads the file into memory.
3. The file is checked for extension and MIME type.
4. The file size is validated.
5. The request continues only if the file passes validation.

Important logic:
- Allowed extensions: .pdf, .doc, .docx
- MIME checking prevents fake file types
- fileSize protects the server from oversized uploads

Without this file, untrusted files could be uploaded and stored.

### roleMiddleware.js

Purpose:
This file checks whether the authenticated user is allowed to access an endpoint.

Why it exists:
Authentication answers, 'Who are you?' Authorization answers, 'Are you allowed to do this?'

Flow:
1. authMiddleware sets req.user.
2. roleMiddleware reads req.user.role.
3. It allows only matching roles.

Without role-based checks, normal users could access admin-only endpoints.

### resumeService.js

Purpose:
This is the main logic for creating, listing, deleting, and downloading resume records.

Why it exists:
The controller should stay thin and the business logic should be reusable.

Flow:
1. The controller accepts the request.
2. The service queries the database.
3. The service retrieves or deletes the matching file.
4. It returns the data to the controller.

Important logic:
- listMyResumes only returns resume records for the logged-in user
- getResumeByIdForUser enforces ownership rules
- deleteResumeById removes both DB data and the file from disk
- zipResumes creates a ZIP using Archiver

This prevents another user from downloading someone else’s resume.

## Notes for Beginners

- JWT is not the same as password storage. It is a token that proves identity.
- bcrypt is used to hash passwords before storing them.
- Multer reads uploaded files from the request and helps the backend handle multipart/form-data.
- The database stores file metadata, while the actual file is stored in the filesystem.
- Admin routes require a valid admin JWT.
- Download routes must verify the user is allowed to access the file before sending it.
