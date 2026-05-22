const express = require('express');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API v2 - 基础功能',
    endpoints: [
      '/api/v1/daily-report',
      '/api/v1/auth',
      '/api/v1/recipe',
      '/api/v1/pricing',
      '/api/v1/store',
      '/api/v1/sync'
    ]
  });
});

module.exports = router;
