<?php
require_once 'config.php';
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET');

$action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {

    // ── REGISTER ──────────────────────────────
    case 'register':
        $name     = clean($_POST['name'] ?? '');
        $email    = clean($_POST['email'] ?? '');
        $password = $_POST['password'] ?? '';

        if (!$name || !$email || !$password) {
            jsonResponse(['success' => false, 'message' => 'All fields are required.']);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonResponse(['success' => false, 'message' => 'Invalid email address.']);
        }
        if (strlen($password) < 6) {
            jsonResponse(['success' => false, 'message' => 'Password must be at least 6 characters.']);
        }

        $conn = getConnection();
        $stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->bind_param("s", $email);
        $stmt->execute();
        $stmt->store_result();

        if ($stmt->num_rows > 0) {
            jsonResponse(['success' => false, 'message' => 'Email already registered.']);
        }

        $hashed = password_hash($password, PASSWORD_BCRYPT);
        $stmt2  = $conn->prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)");
        $stmt2->bind_param("sss", $name, $email, $hashed);

        if ($stmt2->execute()) {
            jsonResponse(['success' => true, 'message' => 'Registration successful! Please login.']);
        } else {
            jsonResponse(['success' => false, 'message' => 'Registration failed. Try again.']);
        }
        $conn->close();
        break;

    // ── LOGIN ─────────────────────────────────
    case 'login':
        $email    = clean($_POST['email'] ?? '');
        $password = $_POST['password'] ?? '';

        if (!$email || !$password) {
            jsonResponse(['success' => false, 'message' => 'Email and password required.']);
        }

        $conn = getConnection();
        $stmt = $conn->prepare("SELECT id, name, email, password, role FROM users WHERE email = ?");
        $stmt->bind_param("s", $email);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 0) {
            jsonResponse(['success' => false, 'message' => 'Invalid credentials.']);
        }

        $user = $result->fetch_assoc();
        if (!password_verify($password, $user['password'])) {
            jsonResponse(['success' => false, 'message' => 'Invalid credentials.']);
        }

        $_SESSION['user_id']   = $user['id'];
        $_SESSION['user_name'] = $user['name'];
        $_SESSION['email']     = $user['email'];
        $_SESSION['role']      = $user['role'];

        jsonResponse([
            'success' => true,
            'message' => 'Login successful!',
            'user'    => [
                'id'   => $user['id'],
                'name' => $user['name'],
                'role' => $user['role']
            ]
        ]);
        $conn->close();
        break;

    // ── LOGOUT ────────────────────────────────
    case 'logout':
        session_destroy();
        jsonResponse(['success' => true, 'message' => 'Logged out successfully.']);
        break;

    // ── CHECK SESSION ─────────────────────────
    case 'check':
        if (isLoggedIn()) {
            jsonResponse([
                'loggedIn' => true,
                'user' => [
                    'id'   => $_SESSION['user_id'],
                    'name' => $_SESSION['user_name'],
                    'role' => $_SESSION['role']
                ]
            ]);
        } else {
            jsonResponse(['loggedIn' => false]);
        }
        break;

    default:
        jsonResponse(['error' => 'Invalid action.'], 400);
}
?>
