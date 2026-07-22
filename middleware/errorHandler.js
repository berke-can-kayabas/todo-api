const errorHandler = (err, req, res, next) => 
{
 // Hatanın bir statü kodu yoksa varsayılan olarak 500 (Sunucu Hatası) ata   
const statusCode = err.status.Code || 500;

// Geliştirici için terminale yazdır (hangi dosyada, hangi satırda patladı)
console.error(`[HATA]: ${err.message}`);
console.error (err.stack);

// Kullanıcıya (Frontend'e) standart bir JSON formatında cevap dön
res.status(statusCode).json
    ({
    success: false,
    message: err.message || "Sunucuda beklemeyen bir hata oluştu.",
    // Sadece geliştirme ortamındayken detaylı hata bilgisini yolla
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
};
module.exports = errorHandler;