const pool = require('../db');

// GET /todos - Tüm görevleri listeler
const getTodos = async (req, res) => {
    const user_id = req.user.id;
    try {
        const result = await pool.query(
            'SELECT cards.* FROM cards JOIN columns ON cards.column_id = columns.id WHERE columns.user_id = $1 ORDER BY cards.id ASC',
            [user_id]
        );
        res.status(200).json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// POST /todos - Yeni görev ekler
const createTodo = async (req, res) => {
    const { title, description, priority, column_id, due_date, color } = req.body;

    if (!title || !due_date || !priority) {
        return res.status(400).json({ error: "Başlık, tarih ve önem derecesi zorunludur." });
    }

    try {
        const user_id = req.user.id;
        let targetColumnId = column_id;

        if (!targetColumnId) {
            const colRes = await pool.query('SELECT id FROM columns WHERE user_id = $1 ORDER BY position LIMIT 1', [user_id]);
            if (colRes.rows.length > 0) {
                targetColumnId = colRes.rows[0].id;
            } else {
                const newCol = await pool.query('INSERT INTO columns (title, position, user_id) VALUES ($1, $2, $3) RETURNING id', ['Yapılacaklar', 1, user_id]);
                targetColumnId = newCol.rows[0].id;
            }
        }

        const result = await pool.query(
            `INSERT INTO cards (title, description, priority, column_id, position, due_date, color) 
             VALUES ($1, $2, $3, $4, 0, $5, $6) RETURNING *`,
            [title, description || '', priority, targetColumnId, due_date, color || '#FFFFFF']
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// PUT /todos/:id - Görev başlığını veya tamamlanma durumunu (sütununu) günceller
const updateTodo = async (req, res) => {
    const { id } = req.params;
    const { title, completed, is_completed, column_id, description, priority, color, due_date } = req.body;

    try {
        let query = 'UPDATE cards SET ';
        const values = [];
        let counter = 1;

        if (title !== undefined) { query += `title = $${counter}, `; values.push(title); counter++; }
        if (description !== undefined) { query += `description = $${counter}, `; values.push(description); counter++; }
        if (priority !== undefined) { query += `priority = $${counter}, `; values.push(priority); counter++; }
        if (column_id !== undefined) { query += `column_id = $${counter}, `; values.push(column_id); counter++; }
        if (color !== undefined) { query += `color = $${counter}, `; values.push(color); counter++; }
        if (due_date !== undefined) { query += `due_date = $${counter}, `; values.push(due_date); counter++; }

        const completionStatus = is_completed !== undefined ? is_completed : completed;
        if (completionStatus !== undefined) {
            query += `is_completed = $${counter}, `;
            values.push(completionStatus);
            counter++;
        }

        if (values.length === 0) {
            return res.status(400).json({ error: "Güncellenecek veri gönderilmedi." });
        }

        query = query.slice(0, -2) + ` WHERE id = $${counter} RETURNING *`;
        values.push(id);

        const result = await pool.query(query, values);

        if (result.rows.length === 0) return res.status(404).json({ message: "Görev bulunamadı" });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE /todos/:id - Görevi siler
const deleteTodo = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM cards WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) return res.status(404).json({ message: "Görev bulunamadı" });
        res.json({ message: "Görev silindi" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    getTodos,
    createTodo,
    updateTodo,
    deleteTodo
};