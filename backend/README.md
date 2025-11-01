# Community Hub Backend

This is the backend server for the Community Hub application, built with Node.js, Express, TypeScript, and Prisma ORM for connecting to a MySQL database.

## Getting Started

Follow these steps to get the backend server up and running.

### 1. Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later recommended)
- A running [MySQL](https://www.mysql.com/) server instance.

### 2. Installation

Navigate into the `backend` directory and install the required dependencies.

```bash
cd backend
npm install
```

### 3. Environment Configuration

Create a `.env` file in the `backend` directory by copying the example file.

```bash
cp .env.example .env
```

Now, open the `.env` file and update the `DATABASE_URL` with your MySQL connection string and add a `JWT_SECRET`.

```env
# Example MySQL connection string
DATABASE_URL="mysql://USER:PASSWORD@HOST:PORT/DATABASE"

# Port for the Express server to run on
PORT=5000

# Secret key for signing JSON Web Tokens (JWT). Use a long, random string.
JWT_SECRET="your-super-secret-and-long-jwt-key"
```
Replace `USER`, `PASSWORD`, `HOST`, `PORT`, and `DATABASE` with your actual MySQL credentials.

### 4. Database Migration

Prisma uses the `schema.prisma` file to manage the database schema. Run the following command to create the database (if it doesn't exist) and apply the schema to it.

This will create all the necessary tables and relations.

```bash
npx prisma migrate dev --name init
```

### 5. Seed the Database (Optional)

To populate your database with the initial mock data (including hashed passwords), run the seed script.

```bash
npm run prisma:seed
```

### 6. Running the Development Server

To start the server in development mode with hot-reloading, use the `dev` script.

```bash
npm run dev
```

The server will be running on the port you specified in your `.env` file (e.g., `http://localhost:5000`).
