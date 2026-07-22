const express = require('express');
const router = express.Router();
const boardController = require('../controllers/boardController');

router.get('/columns', boardController.getBoard);
router.post('/cards', boardController.createCard);
router.put('/cards/:id/move', boardController.moveCard);
router.put('/cards/:id', boardController.updateCard);
router.delete('/cards/:id', boardController.deleteCard);
router.post('/columns', boardController.createColumn);
router.put('/columns/:id', boardController.updateColumn);
router.delete('/columns/:id', boardController.deleteColumn);
module.exports = router;