# 🚀 Jobtica - Employee Management System (Server Side) 🚀

## 📝 Project Overview

Jobtica is a comprehensive **Employee Management System** backend designed to efficiently manage employee workflows, salary payments, and role-based access.  
It supports multiple user roles including **Employee**, **HR**, and **Admin** with specific permissions and functionalities tailored for each role.

---

## ✨ Key Features

- 🔐 **Secure Authentication & Authorization**  
  Firebase Authentication with token verification and role-based access control.

- 🧑‍💻 **Employee Work Management**  
  Employees can submit, update, and delete their daily work logs.

- 💰 **Payroll & Payment Requests**  
  HR can create and manage payment requests for verified employees.

- 💳 **Stripe Payment Integration**  
  Secure payment processing for salary payments using Stripe payment intents.

- 🛠️ **Full CRUD Operations**  
  Manage users, work records, and payment requests with create, read, update, and delete endpoints.

- 📊 **Data Pagination & Filtering**  
  Efficient handling of large datasets with pagination and filtering for payment history and work records.

- 🧑‍💼 **Admin Controls**  
  Admins can manage users (promote to HR, fire users), verify employees, and oversee payroll.

- 🔒 **Environment Variables**  
  Sensitive information such as Firebase keys, MongoDB credentials, and Stripe keys are securely stored in `.env` files.

---

## 🛠️ Technologies Used

- Node.js  
- Express.js  
- MongoDB Atlas  
- Firebase Admin SDK  
- JWT & Firebase Token Verification  
- Stripe API  
- dotenv for environment management  
- CORS middleware  

---

## 🔐 Environment Variables

Create a `.env` file in the root folder with the following:

```bash
PORT=5000
DB_USER=your_mongodb_username
DB_PASS=your_mongodb_password
FB_SERVICE_KEY=base64_encoded_firebase_service_account_json
STRIPE_SECRET_KEY=your_stripe_secret_key
