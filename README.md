# 📚 BookNest — Mini Online Bookstore
### Full Stack Project: HTML + CSS + JavaScript + PHP + MySQL

---

## 📁 Project Structure

```
bookstore/
│
├── index.html              ← Main frontend page
├── database.sql            ← Database setup & seed data
├── .htaccess               ← Apache config
│
├── css/
│   └── style.css           ← All styles (dark literary theme)
│
├── js/
│   └── app.js              ← All frontend JavaScript logic
│
├── php/
│   ├── config.php          ← DB connection & helper functions
│   ├── auth.php            ← Login, Register, Logout API
│   ├── books.php           ← Books CRUD & Reviews API
│   └── cart.php            ← Cart, Checkout & Orders API
│
└── images/                 ← Book cover images go here
    └── placeholder.php     ← Auto-generates missing covers
```

---

## 🛠 Requirements

| Tool | Version |
|------|---------|
| PHP | 7.4+ or 8.x |
| MySQL / MariaDB | 5.7+ |
| Apache | 2.4+ (with mod_rewrite) |
| Browser | Any modern browser |

**Recommended Setup:** XAMPP, WAMP, MAMP, or Laragon (all-in-one local servers)

---

## 🚀 Setup Instructions

### Step 1 — Download a Local Server

Choose one:
- **XAMPP** (Windows/Mac/Linux): https://www.apachefriends.org
- **Laragon** (Windows, recommended): https://laragon.org
- **MAMP** (Mac): https://www.mamp.info

Install and start **Apache** and **MySQL** services.

---

### Step 2 — Copy Project Files

Place the `bookstore/` folder inside your server's web root:

| Server | Web Root |
|--------|----------|
| XAMPP | `C:/xampp/htdocs/bookstore/` |
| Laragon | `C:/laragon/www/bookstore/` |
| MAMP | `/Applications/MAMP/htdocs/bookstore/` |

---

### Step 3 — Create the Database

1. Open your browser and go to: **http://localhost/phpmyadmin**
2. Click **"New"** in the left sidebar
3. Create a database named: `bookstore_db`
4. Click the **"SQL"** tab at the top
5. Open the file `database.sql` from this project
6. Copy all its contents and paste into the SQL box
7. Click **"Go"** to run it

✅ This creates all tables and inserts 12 sample books!

---

### Step 4 — Configure Database Connection

Open `php/config.php` and update if needed:

```php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');        // Your MySQL username
define('DB_PASS', '');            // Your MySQL password (empty by default in XAMPP)
define('DB_NAME', 'bookstore_db');
```

> **XAMPP default**: username = `root`, password = *(empty)*
> **MAMP default**: username = `root`, password = `root`

---

### Step 5 — Run the Project

Open your browser and visit:
```
http://localhost/bookstore
```

🎉 The bookstore should load with books, categories, and full functionality!

---

## 🔑 Default Login Credentials

### Admin Account
| Field | Value |
|-------|-------|
| Email | admin@bookstore.com |
| Password | admin123 |

> Admin can: Add books, Delete books, Manage order statuses

### Regular User
Register a new account from the Login/Register button on the site.

---

## ✨ Features

### 👤 User Features
- ✅ Register & Login (with PHP sessions)
- ✅ Browse all books with cover images
- ✅ Filter by category (Fiction, Science, History, etc.)
- ✅ Search by title or author
- ✅ Sort by price, rating, newest, A-Z
- ✅ View book details with description
- ✅ Add books to cart
- ✅ Update cart quantities / remove items
- ✅ Checkout with delivery address
- ✅ View order history with status
- ✅ Write star ratings & reviews

### 🔧 Admin Features
- ✅ Admin panel in the navbar (after admin login)
- ✅ Add new books to the catalog
- ✅ Delete books
- ✅ View all customer orders
- ✅ Update order status (pending → shipped → delivered)

### 🎨 Design Features
- ✅ Warm dark literary theme
- ✅ Responsive (works on mobile)
- ✅ Smooth modals & animations
- ✅ Toast notifications
- ✅ Slide-in cart panel
- ✅ Pagination
- ✅ Loading states

---

## 🌐 API Reference

All PHP files accept `action` parameter via GET or POST.

### Auth API (`php/auth.php`)
| Action | Method | Parameters | Description |
|--------|--------|-----------|-------------|
| `register` | POST | name, email, password | Create new user |
| `login` | POST | email, password | Login user |
| `logout` | POST | — | Destroy session |
| `check` | GET | — | Check login status |

### Books API (`php/books.php`)
| Action | Method | Parameters | Description |
|--------|--------|-----------|-------------|
| `list` | GET | page, category, search, sort | Get paginated books |
| `single` | GET | id | Get one book + reviews |
| `categories` | GET | — | All categories with counts |
| `featured` | GET | — | Top 4 rated books |
| `review` | POST | book_id, rating, comment | Submit a review |
| `add` | POST | title, author, price, stock... | Admin: add book |
| `delete` | POST | id | Admin: delete book |

### Cart API (`php/cart.php`)
| Action | Method | Parameters | Description |
|--------|--------|-----------|-------------|
| `get_cart` | GET | — | Get cart items |
| `add_to_cart` | POST | id, qty | Add item |
| `update_cart` | POST | id, qty | Change quantity |
| `remove_from_cart` | POST | id | Remove item |
| `clear_cart` | POST | — | Empty cart |
| `place_order` | POST | address | Checkout |
| `my_orders` | GET | — | User's orders |
| `all_orders` | GET | — | Admin: all orders |
| `update_status` | POST | id, status | Admin: update order |

---

## 🖼 Adding Book Cover Images

1. Find book cover images (JPG/PNG format)
2. Name them to match the `cover_image` field in the database
   - Example: `gatsby.jpg`, `sapiens.jpg`, `cleancode.jpg`
3. Place them in the `images/` folder
4. If an image is missing, a placeholder is shown automatically

You can use free book covers from:
- https://openlibrary.org (search → download cover)
- https://covers.openlibrary.org/b/isbn/[ISBN]-L.jpg

---

## 🔒 Security Notes

- Passwords are hashed using PHP `password_hash()` (bcrypt)
- All inputs are sanitized with `htmlspecialchars()` and `strip_tags()`
- Database queries use prepared statements (PDO-style with mysqli)
- Session-based authentication for cart and orders
- Admin endpoints check `$_SESSION['role'] === 'admin'`

---

## 🐛 Common Issues & Fixes

### "Database connection failed"
→ Check `php/config.php` — username/password/database name must match your MySQL setup.

### Page loads but books don't appear
→ Make sure you ran `database.sql` in phpMyAdmin completely.

### "403 Forbidden" or ".htaccess error"
→ Enable `mod_rewrite` in Apache. In XAMPP: open `httpd.conf`, find `#LoadModule rewrite_module` and remove the `#`.

### Sessions not working / always logged out
→ Make sure PHP sessions are enabled. Check `php.ini` for `session.save_path`.

### Images not showing
→ Place `.jpg` files in the `images/` folder with the exact names from the database.

---

## 📦 Technologies Used

| Layer | Technology |
|-------|-----------|
| Structure | HTML5 |
| Styling | CSS3 (Custom Properties, Grid, Flexbox) |
| Interactivity | Vanilla JavaScript (ES6+, Fetch API) |
| Backend | PHP 8 (Procedural with OOP helpers) |
| Database | MySQL with prepared statements |
| Fonts | Google Fonts (Playfair Display + Lato) |
| Server | Apache (XAMPP/Laragon) |

---

## 👨‍💻 For Students — Learning Points

This project demonstrates:
1. **HTML**: Semantic structure, forms, modals, tables
2. **CSS**: Variables, responsive grid, animations, dark theme
3. **JavaScript**: Fetch API (AJAX), DOM manipulation, state management
4. **PHP**: Sessions, prepared statements, REST-style API, password hashing
5. **MySQL**: JOINs, foreign keys, aggregate functions, indexes

---

*Built for Web Design Course — Full Stack Mini Project*
