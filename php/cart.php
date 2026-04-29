<?php
require_once 'config.php';
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {

    // ── GET CART (session-based) ──────────────
    case 'get_cart':
        $cart  = $_SESSION['cart'] ?? [];
        $items = [];

        if (!empty($cart)) {
            $conn = getConnection();
            $ids  = implode(',', array_map('intval', array_keys($cart)));
            $res  = $conn->query("SELECT id, title, author, price, cover_image, stock FROM books WHERE id IN ($ids)");

            while ($row = $res->fetch_assoc()) {
                $qty = $cart[$row['id']];
                $items[] = [
                    'id'          => $row['id'],
                    'title'       => $row['title'],
                    'author'      => $row['author'],
                    'price'       => $row['price'],
                    'cover_image' => $row['cover_image'],
                    'stock'       => $row['stock'],
                    'quantity'    => $qty,
                    'subtotal'    => round($row['price'] * $qty, 2)
                ];
            }
            $conn->close();
        }

        $total = array_sum(array_column($items, 'subtotal'));
        jsonResponse(['success' => true, 'items' => $items, 'total' => round($total, 2), 'count' => array_sum($cart)]);
        break;

    // ── ADD TO CART ───────────────────────────
    case 'add_to_cart':
        $id  = intval($_POST['id'] ?? 0);
        $qty = max(1, intval($_POST['qty'] ?? 1));
        if (!$id) jsonResponse(['success' => false, 'message' => 'Invalid book.']);

        // Check stock
        $conn = getConnection();
        $res  = $conn->query("SELECT stock FROM books WHERE id=$id");
        $book = $res->fetch_assoc();
        if (!$book || $book['stock'] < 1) {
            jsonResponse(['success' => false, 'message' => 'Out of stock.']);
        }

        $_SESSION['cart'][$id] = ($_SESSION['cart'][$id] ?? 0) + $qty;
        $count = array_sum($_SESSION['cart']);

        jsonResponse(['success' => true, 'message' => 'Added to cart!', 'count' => $count]);
        $conn->close();
        break;

    // ── UPDATE CART QUANTITY ──────────────────
    case 'update_cart':
        $id  = intval($_POST['id'] ?? 0);
        $qty = intval($_POST['qty'] ?? 1);

        if ($qty <= 0) {
            unset($_SESSION['cart'][$id]);
        } else {
            $_SESSION['cart'][$id] = $qty;
        }

        jsonResponse(['success' => true, 'message' => 'Cart updated.']);
        break;

    // ── REMOVE FROM CART ──────────────────────
    case 'remove_from_cart':
        $id = intval($_POST['id'] ?? 0);
        unset($_SESSION['cart'][$id]);
        jsonResponse(['success' => true, 'message' => 'Item removed.']);
        break;

    // ── CLEAR CART ────────────────────────────
    case 'clear_cart':
        $_SESSION['cart'] = [];
        jsonResponse(['success' => true, 'message' => 'Cart cleared.']);
        break;

    // ── PLACE ORDER ───────────────────────────
    case 'place_order':
        if (!isLoggedIn()) jsonResponse(['success' => false, 'message' => 'Please login to place an order.']);

        $cart    = $_SESSION['cart'] ?? [];
        $address = clean($_POST['address'] ?? '');

        if (empty($cart)) jsonResponse(['success' => false, 'message' => 'Your cart is empty.']);
        if (!$address)    jsonResponse(['success' => false, 'message' => 'Delivery address is required.']);

        $conn   = getConnection();
        $userId = $_SESSION['user_id'];
        $total  = 0;
        $items  = [];

        // Validate stock & calculate total
        foreach ($cart as $bookId => $qty) {
            $res  = $conn->query("SELECT id, title, price, stock FROM books WHERE id=" . intval($bookId));
            $book = $res->fetch_assoc();
            if (!$book || $book['stock'] < $qty) {
                jsonResponse(['success' => false, 'message' => "Insufficient stock for: {$book['title']}"]);
            }
            $subtotal = $book['price'] * $qty;
            $total   += $subtotal;
            $items[]  = ['id' => $bookId, 'qty' => $qty, 'price' => $book['price']];
        }

        // Create order
        $stmt = $conn->prepare("INSERT INTO orders (user_id, total, address) VALUES (?,?,?)");
        $stmt->bind_param("ids", $userId, $total, $address);
        $stmt->execute();
        $orderId = $conn->insert_id;

        // Insert order items & reduce stock
        foreach ($items as $item) {
            $s = $conn->prepare("INSERT INTO order_items (order_id, book_id, quantity, price) VALUES (?,?,?,?)");
            $s->bind_param("iiid", $orderId, $item['id'], $item['qty'], $item['price']);
            $s->execute();
            $conn->query("UPDATE books SET stock = stock - {$item['qty']} WHERE id = {$item['id']}");
        }

        // Clear cart
        $_SESSION['cart'] = [];

        jsonResponse(['success' => true, 'message' => 'Order placed successfully!', 'order_id' => $orderId]);
        $conn->close();
        break;

    // ── GET USER ORDERS ───────────────────────
    case 'my_orders':
        if (!isLoggedIn()) jsonResponse(['success' => false, 'message' => 'Please login.']);
        $userId = $_SESSION['user_id'];
        $conn   = getConnection();

        $stmt = $conn->prepare("SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC");
        $stmt->bind_param("i", $userId);
        $stmt->execute();
        $orders = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

        foreach ($orders as &$order) {
            $oi   = $conn->prepare("SELECT oi.*, b.title, b.cover_image FROM order_items oi JOIN books b ON oi.book_id=b.id WHERE oi.order_id=?");
            $oi->bind_param("i", $order['id']);
            $oi->execute();
            $order['items'] = $oi->get_result()->fetch_all(MYSQLI_ASSOC);
        }

        jsonResponse(['success' => true, 'orders' => $orders]);
        $conn->close();
        break;

    // ── ADMIN: ALL ORDERS ─────────────────────
    case 'all_orders':
        if (!isAdmin()) jsonResponse(['success' => false, 'message' => 'Unauthorized.'], 403);
        $conn   = getConnection();
        $result = $conn->query("SELECT o.*, u.name as user_name, u.email FROM orders o JOIN users u ON o.user_id=u.id ORDER BY o.created_at DESC");
        jsonResponse(['success' => true, 'orders' => $result->fetch_all(MYSQLI_ASSOC)]);
        $conn->close();
        break;

    // ── ADMIN: UPDATE ORDER STATUS ────────────
    case 'update_status':
        if (!isAdmin()) jsonResponse(['success' => false, 'message' => 'Unauthorized.'], 403);
        $id     = intval($_POST['id'] ?? 0);
        $status = clean($_POST['status'] ?? '');
        $valid  = ['pending','processing','shipped','delivered','cancelled'];

        if (!$id || !in_array($status, $valid)) {
            jsonResponse(['success' => false, 'message' => 'Invalid data.']);
        }

        $conn = getConnection();
        $stmt = $conn->prepare("UPDATE orders SET status=? WHERE id=?");
        $stmt->bind_param("si", $status, $id);
        $stmt->execute();
        jsonResponse(['success' => true, 'message' => 'Order status updated.']);
        $conn->close();
        break;

    default:
        jsonResponse(['error' => 'Invalid action.'], 400);
}
?>
