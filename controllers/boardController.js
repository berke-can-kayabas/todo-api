const pool = require('../db');
const getBoard = async (req, res) => {
    try {
        const user_id = req.user.id;
        const columnsResult = await pool.query('SELECT * FROM columns WHERE user_id = $1 ORDER BY position ASC', [user_id]);
        const columns = columnsResult.rows;

        for (let col of columns) {
            const cardsResult = await pool.query('SELECT * FROM cards WHERE column_id = $1 ORDER BY position ASC', [col.id]);
            col.cards = cardsResult.rows;
        }

        res.json(columns);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const createCard = async (req, res) => {
    const { column_id, title, description, due_date, priority, color } = req.body;

    if (!title || !due_date || !priority) {
        return res.status(400).json({ error: "Başlık, tarih ve önem derecesi zorunludur." });
    }

    try {
        const countResult = await pool.query('SELECT COUNT(*) FROM cards WHERE column_id = $1', [column_id]);
        const position = parseInt(countResult.rows[0].count);

        const result = await pool.query(
            'INSERT INTO cards (column_id, title, description, position, due_date, priority, color) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
            [column_id, title, description || '', position, due_date, priority, color || '#FFFFFF']
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const moveCard = async (req, res) => {
    const { id } = req.params;
    const { targetColumnId, newPosition } = req.body;

    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        const cardRes = await client.query('SELECT * FROM cards WHERE id = $1', [id]);
        if (cardRes.rows.length === 0) {
            throw new Error('Kart bulunamadı');
        }

        const card = cardRes.rows[0];
        const oldColumnId = card.column_id;
        const oldPosition = card.position;

        if (oldColumnId === targetColumnId) {
            if (oldPosition < newPosition) {
                await client.query(
                    'UPDATE cards SET position = position - 1 WHERE column_id = $1 AND position > $2 AND position <= $3',
                    [oldColumnId, oldPosition, newPosition]
                );
            } else if (oldPosition > newPosition) {
                await client.query(
                    'UPDATE cards SET position = position + 1 WHERE column_id = $1 AND position >= $2 AND position < $3',
                    [oldColumnId, newPosition, oldPosition]
                );
            }
        }

        else {
            await client.query(
                'UPDATE cards SET position = position - 1 WHERE column_id = $1 AND position > $2',
                [oldColumnId, oldPosition]
            );
            await client.query(
                'UPDATE cards SET position = position + 1 WHERE column_id = $1 AND position >= $2',
                [targetColumnId, newPosition]
            );
        }

        await client.query(
            'UPDATE cards SET column_id = $1, position = $2 WHERE id = $3',
            [targetColumnId, newPosition, id]
        );

        await client.query('COMMIT');
        res.json({ message: 'Kart taşındı' });

    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
};

const deleteCard = async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM cards WHERE id = $1', [id]);
        res.json({ message: "Kart silindi" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const updateCard = async (req, res) => {
    const { id } = req.params;
    const { title, description, priority, due_date, color, is_completed } = req.body;

    // is_completed güncellemesi için başlık şartı aramayalım, sadece toggle ediliyor olabilir
    // Ancak full update gönderiliyorsa title yine gerekebilir.
    // Frontend'den sadece { is_completed: true } gelirse title undefined olur.
    // Bu yüzden validasyonu biraz esnetmek gerekebilir veya frontend'in tüm veriyi göndermesi gerekir.
    // Şimdilik basitlik adına: Eğer sadece is_completed gönderiliyorsa diğerleri opsiyonel olsun.

    // Ama mevcut yapıda UPDATE sorgusu sabit. Dinamik yapmak en iyisi.
    // SQL'i dinamik yapalım boardController.js'de de todoController'da yaptığımız gibi.

    try {
        let query = 'UPDATE cards SET ';
        const values = [];
        let counter = 1;

        if (title !== undefined) { query += `title = $${counter}, `; values.push(title); counter++; }
        if (description !== undefined) { query += `description = $${counter}, `; values.push(description); counter++; }
        if (priority !== undefined) { query += `priority = $${counter}, `; values.push(priority); counter++; }
        if (due_date !== undefined) { query += `due_date = $${counter}, `; values.push(due_date); counter++; }
        if (color !== undefined) { query += `color = $${counter}, `; values.push(color); counter++; }
        if (is_completed !== undefined) { query += `is_completed = $${counter}, `; values.push(is_completed); counter++; }

        query = query.slice(0, -2) + ` WHERE id = $${counter} RETURNING *`;
        values.push(id);

        const result = await pool.query(query, values);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Kart bulunamadı" });
        }

        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const createColumn = async (req, res) => {
    const { title } = req.body;
    const user_id = req.user.id;
    try {
        const posResult = await pool.query('SELECT COALESCE(MAX(position), 0) + 1 as new_pos FROM columns WHERE user_id = $1', [user_id]);
        const newPos = posResult.rows[0].new_pos;

        const result = await pool.query(
            'INSERT INTO columns (title, position, user_id) VALUES ($1, $2, $3) RETURNING *',
            [title, newPos, user_id]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const updateColumn = async (req, res) => {
    const { id } = req.params;
    const { title } = req.body;
    try {
        const result = await pool.query(
            'UPDATE columns SET title = $1 WHERE id = $2 RETURNING *',
            [title, id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: "Kolon bulunamadı" });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const deleteColumn = async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM columns WHERE id = $1', [id]);
        res.json({ message: "Kolon silindi" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    getBoard,
    createCard,
    moveCard,
    deleteCard,
    updateCard,
    createColumn,
    updateColumn,
    deleteColumn
};