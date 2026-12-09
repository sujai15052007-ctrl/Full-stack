const express = require('express')
const {
  listTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} = require('./taskController')

const router = express.Router()

router.route('/')
  .get(listTasks)
  .post(createTask)

router.route('/:id')
  .get(getTask)
  .patch(updateTask)
  .delete(deleteTask)

module.exports = router