<?php
require_once 'config.php';
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$action = $_GET['action'] ?? $_POST['action'] ?? 'list';

switch ($action) {

    // ── LIST ALL BOOKS ────────────────────────
    case 'list':
        $conn     = getConnection();
        $category = intval($_GET['category'] ?? 0);
        $search   = clean($_GET['search'] ?? '');
        $sort     = $_GET['sort'] ?? 'newest';
        $page     = max(1, intval($_GET['page'] ?? 1));
        $limit    = 8;
        $offset   = ($page - 1) * $limit;

        $where = "WHERE 1=1";
        $params = [];
        $types  = "";

        if ($category > 0) {
            $where .= " AND b.category_id = ?";
            $params[] = $category;
            $types   .= "i";
        }
        if ($search !== '') {
            $like     = "%$search%";
            $where   .= " AND (b.title LIKE ? OR b.author LIKE ?)";
            $params[] = $like;
            $params[] = $like;
            $types   .= "ss";
        }

        $orderBy = match($sort) {
            'price_asc'  => "b.price ASC",
            'price_desc' => "b.price DESC",
            'rating'     => "b.rating DESC",
            'title'      => "b.title ASC",
            default      => "b.created_at DESC"
        };

        // Count total
        $countSQL = "SELECT COUNT(*) as total FROM books b $where";
        $stmtC = $conn->prepare($countSQL);
        if (!empty($params)) $stmtC->bind_param($types, ...$params);
        $stmtC->execute();
        $total = $stmtC->get_result()->fetch_assoc()['total'];

        // Fetch books
        $sql = "SELECT b.*, c.name as category_name 
                FROM books b 
                LEFT JOIN categories c ON b.category_id = c.id 
                $where 
                ORDER BY $orderBy 
                LIMIT ? OFFSET ?";
        $params[] = $limit;
        $params[] = $offset;
        $types   .= "ii";

        $stmt = $conn->prepare($sql);
        $stmt->bind_param($types, ...$params);
        $stmt->execute();
        $books = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

        jsonResponse([
            'success' => true,
            'books'   => $books,
            'total'   => $total,
            'pages'   => ceil($total / $limit),
            'current' => $page
        ]);
        $conn->close();
        break;

    // ── SINGLE BOOK ───────────────────────────
    case 'single':
        $id = intval($_GET['id'] ?? 0);
        if (!$id) jsonResponse(['success' => false, 'message' => 'Book ID required.']);

        $conn = getConnection();
        $stmt = $conn->prepare("
            SELECT b.*, c.name as category_name 
            FROM books b 
            LEFT JOIN categories c ON b.category_id = c.id 
            WHERE b.id = ?");
        $stmt->bind_param("i", $id);
        $stmt->execute();
        $book = $stmt->get_result()->fetch_assoc();

        if (!$book) jsonResponse(['success' => false, 'message' => 'Book not found.']);

        // Reviews
        $rev = $conn->prepare("
            SELECT r.*, u.name as user_name 
            FROM reviews r 
            JOIN users u ON r.user_id = u.id 
            WHERE r.book_id = ? 
            ORDER BY r.created_at DESC");
        $rev->bind_param("i", $id);
        $rev->execute();
        $reviews = $rev->get_result()->fetch_all(MYSQLI_ASSOC);

        jsonResponse(['success' => true, 'book' => $book, 'reviews' => $reviews]);
        $conn->close();
        break;

    // ── CATEGORIES ────────────────────────────
    case 'categories':
        $conn   = getConnection();
        $result = $conn->query("SELECT c.*, COUNT(b.id) as book_count FROM categories c LEFT JOIN books b ON c.id = b.category_id GROUP BY c.id");
        jsonResponse(['success' => true, 'categories' => $result->fetch_all(MYSQLI_ASSOC)]);
        $conn->close();
        break;

    // ── FEATURED / TOP RATED ──────────────────
    case 'featured':
        $conn   = getConnection();
        $result = $conn->query("SELECT b.*, c.name as category_name FROM books b LEFT JOIN categories c ON b.category_id = c.id ORDER BY b.rating DESC LIMIT 4");
        jsonResponse(['success' => true, 'books' => $result->fetch_all(MYSQLI_ASSOC)]);
        $conn->close();
        break;

    // ── ADD REVIEW ────────────────────────────
    case 'review':
        if (!isLoggedIn()) jsonResponse(['success' => false, 'message' => 'Please login first.']);
        $book_id = intval($_POST['book_id'] ?? 0);
        $rating  = intval($_POST['rating'] ?? 0);
        $comment = clean($_POST['comment'] ?? '');

        if (!$book_id || $rating < 1 || $rating > 5) {
            jsonResponse(['success' => false, 'message' => 'Invalid review data.']);
        }

        $conn   = getConnection();
        $userId = $_SESSION['user_id'];

        // Check duplicate
        $check = $conn->prepare("SELECT id FROM reviews WHERE user_id=? AND book_id=?");
        $check->bind_param("ii", $userId, $book_id);
        $check->execute();
        $check->store_result();
        if ($check->num_rows > 0) jsonResponse(['success' => false, 'message' => 'Already reviewed.']);

        $stmt = $conn->prepare("INSERT INTO reviews (user_id, book_id, rating, comment) VALUES (?,?,?,?)");
        $stmt->bind_param("iiis", $userId, $book_id, $rating, $comment);
        $stmt->execute();

        // Update book average rating
        $conn->query("UPDATE books SET rating = (SELECT AVG(rating) FROM reviews WHERE book_id=$book_id) WHERE id=$book_id");

        jsonResponse(['success' => true, 'message' => 'Review submitted!']);
        $conn->close();
        break;

    // ── ADMIN: ADD BOOK ───────────────────────
    case 'add':
        if (!isAdmin()) jsonResponse(['success' => false, 'message' => 'Unauthorized.'], 403);
        $title       = clean($_POST['title'] ?? '');
        $author      = clean($_POST['author'] ?? '');
        $description = clean($_POST['description'] ?? '');
        $price       = floatval($_POST['price'] ?? 0);
        $stock       = intval($_POST['stock'] ?? 0);
        $category_id = intval($_POST['category_id'] ?? 0);
        $cover       = clean($_POST['cover_image'] ?? 'default.jpg');

        if (!$title || !$author || $price <= 0) {
            jsonResponse(['success' => false, 'message' => 'Title, author and price are required.']);
        }

        $conn = getConnection();
        $stmt = $conn->prepare("INSERT INTO books (title, author, description, price, stock, category_id, cover_image) VALUES (?,?,?,?,?,?,?)");
        $stmt->bind_param("sssdiis", $title, $author, $description, $price, $stock, $category_id, $cover);

        if ($stmt->execute()) {
            jsonResponse(['success' => true, 'message' => 'Book added!', 'id' => $conn->insert_id]);
        } else {
            jsonResponse(['success' => false, 'message' => 'Failed to add book.']);
        }
        $conn->close();
        break;

    // ── ADMIN: DELETE BOOK ────────────────────
    case 'delete':
        if (!isAdmin()) jsonResponse(['success' => false, 'message' => 'Unauthorized.'], 403);
        $id = intval($_POST['id'] ?? 0);
        if (!$id) jsonResponse(['success' => false, 'message' => 'Book ID required.']);

        $conn = getConnection();
        $stmt = $conn->prepare("DELETE FROM books WHERE id=?");
        $stmt->bind_param("i", $id);
        $stmt->execute();
        jsonResponse(['success' => true, 'message' => 'Book deleted.']);
        $conn->close();
        break;

    default:
        jsonResponse(['error' => 'Invalid action.'], 400);
}
?>
