<?php
// Generates a simple placeholder cover when no image found
// Usage: images/default.jpg
header('Content-Type: image/svg+xml');
echo '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" viewBox="0 0 200 300">
  <rect width="200" height="300" fill="#252220"/>
  <rect x="10" y="10" width="180" height="280" fill="none" stroke="#c8903a" stroke-width="2"/>
  <text x="100" y="130" text-anchor="middle" font-size="48" fill="#c8903a">📖</text>
  <text x="100" y="170" text-anchor="middle" font-size="14" fill="#9a9080" font-family="serif">Book Cover</text>
  <text x="100" y="195" text-anchor="middle" font-size="11" fill="#6a6058" font-family="serif">No Image</text>
</svg>';
?>
