const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

    if (!token) {
        return res.status(401).json({ error: 'Erişim reddedildi. Token bulunamadı.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'gizli_anahtar'); // .env'den almalı aslında
        req.user = decoded; // { id: 1, username: '...' }
        next();
    } catch (error) {
        return res.status(403).json({ error: 'Geçersiz token.' });
    }
};

module.exports = verifyToken;
