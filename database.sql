-- ================================================
-- Mini Online Bookstore - Database Setup
-- ================================================

CREATE DATABASE IF NOT EXISTS bookstore_db;
USE bookstore_db;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categories Table
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE
);

-- Books Table
CREATE TABLE IF NOT EXISTS books (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    author VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cover_image VARCHAR(255) DEFAULT 'default.jpg',
    category_id INT,
    stock INT DEFAULT 0,
    rating DECIMAL(3,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    address TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    book_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
);

-- Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    book_id INT NOT NULL,
    rating INT CHECK(rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (book_id) REFERENCES books(id)
);

-- ================================================
-- Seed Data
-- ================================================

-- Categories
INSERT INTO categories (name, slug) VALUES
('Fiction', 'fiction'),
('Science', 'science'),
('History', 'history'),
('Technology', 'technology'),
('Biography', 'biography'),
('Self Help', 'self-help');

-- Admin User (password: admin123)
INSERT INTO users (name, email, password, role) VALUES
('Admin User', 'admin@bookstore.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

-- Sample Books
INSERT INTO books (title, author, description, price, cover_image, category_id, stock, rating) VALUES
('The Great Gatsby', 'F. Scott Fitzgerald', 'A story of the mysteriously wealthy Jay Gatsby and his love for Daisy Buchanan.', 12.99, 'gatsby.jpg', 1, 50, 4.5),
('To Kill a Mockingbird', 'Harper Lee', 'A Pulitzer Prize-winning masterwork of honor and injustice.', 10.99, 'mockingbird.jpg', 1, 40, 4.8),
('A Brief History of Time', 'Stephen Hawking', 'A landmark volume in science writing by one of the great minds of our time.', 14.99, 'hawking.jpg', 2, 30, 4.7),
('Sapiens', 'Yuval Noah Harari', 'A brief history of humankind from the Stone Age to the 21st century.', 16.99, 'sapiens.jpg', 3, 60, 4.6),
('Clean Code', 'Robert C. Martin', 'A handbook of agile software craftsmanship.', 29.99, 'cleancode.jpg', 4, 25, 4.4),
('Steve Jobs', 'Walter Isaacson', 'The exclusive biography of Apple co-founder Steve Jobs.', 18.99, 'stevejobs.jpg', 5, 35, 4.3),
('Atomic Habits', 'James Clear', 'Tiny changes, remarkable results. Transform your life with good habits.', 15.99, 'atomichabits.jpg', 6, 70, 4.9),
('1984', 'George Orwell', 'A dystopian novel set in a totalitarian society ruled by Big Brother.', 9.99, '1984.jpg', 1, 45, 4.7),
('The Pragmatic Programmer', 'David Thomas', 'Your journey to mastery in modern software development.', 35.99, 'pragmatic.jpg', 4, 20, 4.5),
('Educated', 'Tara Westover', 'A memoir about a young girl who leaves her survivalist family to pursue education.', 13.99, 'educated.jpg', 5, 55, 4.6),
('Cosmos', 'Carl Sagan', 'A personal voyage through the universe, exploring science and civilization.', 17.99, 'cosmos.jpg', 2, 30, 4.8),
('The Power of Now', 'Eckhart Tolle', 'A guide to spiritual enlightenment and living in the present moment.', 11.99, 'powerofnow.jpg', 6, 40, 4.4);
