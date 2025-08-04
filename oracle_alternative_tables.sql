-- Alternative HS Codes table (hs_master)
CREATE TABLE hs_master (
    code VARCHAR2(10) PRIMARY KEY,
    description VARCHAR2(200),
    unit VARCHAR2(10),
    rate NUMBER(10,2)
);

-- Alternative Products table (product_master)
CREATE TABLE product_master (
    code VARCHAR2(20) PRIMARY KEY,
    name VARCHAR2(100),
    hs_code VARCHAR2(10),
    price NUMBER(10,2),
    description VARCHAR2(500)
);

-- Alternative Customers table (customer_master)
CREATE TABLE customer_master (
    code VARCHAR2(20) PRIMARY KEY,
    name VARCHAR2(100),
    ntn VARCHAR2(20),
    strn VARCHAR2(20),
    address VARCHAR2(200),
    phone VARCHAR2(20),
    email VARCHAR2(100)
);

-- Insert data into alternative tables
INSERT INTO hs_master (code, description, unit, rate) VALUES ('5208.11.00', 'Cotton fabric unbleached', 'MTR', 10.50);
INSERT INTO hs_master (code, description, unit, rate) VALUES ('6109.10.00', 'Cotton T-shirts', 'PCS', 15.75);

INSERT INTO product_master (code, name, hs_code, price, description) VALUES ('PROD001', 'Cotton Fabric Premium', '5208.11.00', 65.00, 'High quality cotton fabric');
INSERT INTO product_master (code, name, hs_code, price, description) VALUES ('PROD002', 'Basic T-Shirt', '6109.10.00', 15.00, 'Basic cotton t-shirt');

INSERT INTO customer_master (code, name, ntn, strn, address, phone, email) VALUES ('CUST001', 'ABC Textiles', '1234567-8', 'STR-001', 'Karachi, Pakistan', '+92-21-1234567', 'info@abctextiles.com');
INSERT INTO customer_master (code, name, ntn, strn, address, phone, email) VALUES ('CUST002', 'XYZ Garments', '2345678-9', 'STR-002', 'Lahore, Pakistan', '+92-42-2345678', 'contact@xyzgarments.com');

COMMIT;