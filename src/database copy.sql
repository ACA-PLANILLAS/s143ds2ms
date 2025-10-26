
CREATE DATABASE IF NOT EXISTS roles_uca;
USE roles_uca;


-- Tabla platos (dish)
CREATE TABLE IF NOT EXISTS dish (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_stock INT DEFAULT 0,
  available_stock INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabla pedidos (order)
CREATE TABLE IF NOT EXISTS `order` (
  id CHAR(36) PRIMARY KEY,
  userId CHAR(36) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  pickup_method ENUM('pickup','delivery') NOT NULL DEFAULT 'pickup',
  pickup_time DATETIME NULL, -- momento acordado para retiro
  status ENUM('pending','confirmed','preparing','ready','picked','cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES user(id)
);

-- Tabla items del pedido (order_item)
CREATE TABLE IF NOT EXISTS order_item (
  id CHAR(36) PRIMARY KEY,
  orderId CHAR(36) NOT NULL,
  dishId CHAR(36) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  FOREIGN KEY (orderId) REFERENCES `order`(id) ON DELETE CASCADE,
  FOREIGN KEY (dishId) REFERENCES dish(id)
);


CREATE TABLE IF NOT EXISTS user (
  id CHAR(36) PRIMARY KEY,
  username VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('user', 'administrator', 'superadministrator') NOT NULL, 
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(255) NOT NULL,
  birthdate DATE,
  address VARCHAR(255),
  salt VARCHAR(256),
  token VARCHAR(256),
  banned BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS book (
  id CHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  isbn VARCHAR(20) UNIQUE,
  description TEXT,
  total_stock INT DEFAULT 1,
  available_stock INT DEFAULT 1,
  published_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabla rentals (alquileres)
CREATE TABLE IF NOT EXISTS rental (
  id CHAR(36) PRIMARY KEY,
  bookId CHAR(36) NOT NULL,
  userId CHAR(36) NOT NULL,
  rent_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  due_date DATE NOT NULL,
  return_date DATETIME NULL,
  status ENUM('rented','returned','late') DEFAULT 'rented',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (bookId) REFERENCES book(id),
  FOREIGN KEY (userId) REFERENCES user(id)
);