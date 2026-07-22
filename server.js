const express = require('express'); // Server restart trigger
const cors = require('cors');
const boardRoutes = require('./routes/boardRoutes');
const todoRoutes = require('./routes/todoRoutes');

const authRoutes = require('./routes/authRoutes');
const verifyToken = require('./middleware/authMiddleware');

// 1. Yeni: Hata yönetimi middleware'ini içe aktarıyoruz
// (middleware/errorHandler.js dosyasını oluşturduğunu varsayıyorum)
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Public Routes
app.use('/api/auth', authRoutes);

// Protected Routes
app.use('/api', verifyToken, boardRoutes);
app.use('/todos', verifyToken, todoRoutes);

// --- YENİ EKLENEN HATA YÖNETİMİ BÖLÜMÜ ---

// 2. 404 Bulunamadı Yakalayıcısı
// Yukarıdaki route'lardan hiçbirine eşleşmeyen bir istek gelirse devreye girer.
app.use((req, res, next) => {
    const error = new Error(`İstenen yol bulunamadı: ${req.originalUrl}`);
    error.statusCode = 404;
    next(error); // Hatayı alıp aşağıdaki global hata yakalayıcıya gönderir
});

// 3. Global Hata Yakalayıcı (MUTLAKA EN ALTTA OLMALI)
// Hem 404'ten hem de controller'lardan fırlatılan tüm hatalar buraya düşer.
app.use(errorHandler);

// -----------------------------------------

app.listen(PORT, () => {
    console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor.`);
});