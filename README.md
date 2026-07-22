# Node.js + Express + PostgreSQL To-Do List Uygulaması

Bu proje, bir "Yapılacaklar Listesi" (To-Do List) uygulamasıdır. Backend tarafında **Node.js** ve **Express.js**, veritabanı olarak **PostgreSQL** kullanılmıştır. Frontend tarafı ise HTML, CSS ve JavaScript ile modüler bir yapıda geliştirilmiştir.

## Proje Yapısı

```text
todo-api/
│
├── controllers/
│   ├── authController.js
│   ├── boardController.js
│   ├── todoController.js
├── middleware/
│   ├── authMiddleware.js
├── public/
│   ├── app.js
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── style.css
├── routes/
│   ├── authRoutes.js
│   ├── boardRoutes.js
│   ├── todoRoutes.js
├── .env.example
├── db.js
├── package-lock.json
├── package.json
├── server.js

## Kurulum ve Çalıştırma

### 1. Gereksinimler

- Node.js
- PostgreSQL
- Postman (Test için)

### 2. Kurulum

Öncelikle proje bağımlılıklarını yükleyin:

npm install


### 3. Veritabanı Ayarları

1. PostgreSQL'de `todo_db` adında bir veritabanı oluşturun ve gerekli tabloyu oluşturmak için bu dosyadaki SQL komutlarını çalıştırın;

DROP TABLE IF EXISTS todos;     ## Tablolar varsa siler 
DROP TABLE IF EXISTS cards;
DROP TABLE IF EXISTS columns;
DROP TABLE IF EXISTS users;

-- 1. Görevler Tablosu
CREATE TABLE todos (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    completed BOOLEAN DEFAULT FALSE
);

-- 2. Sütunlar (Listeler) Tablosu
CREATE TABLE columns (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    position INTEGER NOT NULL
);

-- 3. Kartlar Tablosu
CREATE TABLE cards (
    id SERIAL PRIMARY KEY,
    column_id INTEGER REFERENCES columns(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    priority VARCHAR(50) DEFAULT 'Normal',
    position INTEGER NOT NULL,
    due_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Kullanıcılar Tablosu
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);


2. `.env.example` dosyasının adını `.env` olarak değiştirin ve kendi veritabanı bilgilerinizi girin (Varsayılan olarak `db.js` içinde `postgres` kullanıcısı ve `lunace` şifresi fallback olarak ayarlıdır, kendi ayarlarınıza göre güncelleyin).

### 4. Uygulamayı Başlatma

Geliştirme modunda (nodemon ile) çalıştırmak için:

npm run dev


Normal modda çalıştırmak için:

npm start


Sunucu varsayılan olarak `http://localhost:3000` adresinde çalışacaktır.
Tarayıcınızda bu adrese giderek uygulamayı kullanabilirsiniz.

## API Dokümantasyonu

| İşlem | Metot | URL | Açıklama |
|---|---|---|---|
| Listeleme | `GET` | `/todos` | Tüm görevleri listeler |
| Ekleme | `POST` | `/todos` | Yeni görev ekler { "title": "..." } |
| Güncelleme | `PUT` | `/todos/:id` | Görevi günceller { "completed": true } |
| Silme | `DELETE` | `/todos/:id` | Görevi siler |

## Proje Detayları

- **Backend**: RESTful API standartlarına uygun olarak geliştirilmiştir.
- **Veritabanı**: `pg` modülü ile PostgreSQL bağlantısı sağlanmıştır.
- **Frontend**: Modüler yapı (HTML, CSS, JS ayrılmış) kullanılmıştır.
- **Güvenlik**: `dotenv` kullanılarak hassas bilgiler (veritabanı şifresi vb.) koddan ayrıştırılmıştır (Fallback yapısı ödev teslim kolaylığı için korunmuştur).

## NOT:
Projeye JWT Authentication (Kullanıcı Giriş Sistemi) ve Middleware yapısı eklenmiştir (/middleware klasörü
ve /routes/authRoutes.js dosyaları). Ancak ödev kontrolü sırasında test kolaylığı sağlaması amacıyla /todos
rotasındaki token zorunluluğu server.js dosyasında geçici olarak devre dışı bırakılmıştır. İstenirse yorum
satırları kaldırılarak aktif edilebilir.