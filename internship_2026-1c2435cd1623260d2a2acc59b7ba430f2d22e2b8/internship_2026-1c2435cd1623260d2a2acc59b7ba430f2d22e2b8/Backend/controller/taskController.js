const mongoose = require('mongoose')
const Task = require('../models/Task')

const priorities = new Set(['low', 'medium', 'high'])
const allowedFields = new Set(['title', 'description', 'completed', 'dueDate', 'priority'])

function createHttpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function parseTaskData(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createHttpError(400, 'Request body must be an object.')
  }

  const unsupportedField = Object.keys(body).find((field) => !allowedFields.has(field))
  if (unsupportedField) {
    throw createHttpError(400, `Unsupported task field: ${unsupportedField}.`)
  }

  const taskData = {}

  if ('title' in body) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 200) {
      throw createHttpError(400, 'Title must be between 1 and 200 characters.')
    }
    taskData.title = body.title.trim()
  } else if (!partial) {
    throw createHttpError(400, 'Title is required.')
  }

  if ('description' in body) {
    if (typeof body.description !== 'string' || body.description.length > 1000) {
      throw createHttpError(400, 'Description must be a string of at most 1000 characters.')
    }
    taskData.description = body.description.trim()
  }

  if ('completed' in body) {
    if (typeof body.completed !== 'boolean') {
      throw createHttpError(400, 'Completed must be a boolean.')
    }
    taskData.completed = body.completed
  }

  if ('dueDate' in body) {
    if (body.dueDate === null) {
      taskData.dueDate = null
    } else {
      const dueDate = new Date(body.dueDate)
      if (typeof body.dueDate !== 'string' || Number.isNaN(dueDate.getTime())) {
        throw createHttpError(400, 'Due date must be a valid date string or null.')
      }
      taskData.dueDate = dueDate
    }
  }

  if ('priority' in body) {
    if (typeof body.priority !== 'string' || !priorities.has(body.priority)) {
      throw createHttpError(400, 'Priority must be low, medium, or high.')
    }
    taskData.priority = body.priority
  }

  if (partial && Object.keys(taskData).length === 0) {
    throw createHttpError(400, 'Provide at least one task field to update.')
  }

  return taskData
}

function validateTaskId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(400, 'Task ID is invalid.')
  }
}

async function listTasks(_request, response) {
  const tasks = await Task.find().sort({ createdAt: -1 })
  return response.json({ tasks })
}

async function getTask(request, response) {
  validateTaskId(request.params.id)
  const task = await Task.findById(request.params.id)

  if (!task) {
    throw createHttpError(404, 'Task not found.')
  }

  return response.json({ task })
}

async function createTask(request, response) {
  const task = await Task.create(parseTaskData(request.body))
  return response.status(201).json({ message: 'Task created successfully.', task })
}

async function updateTask(request, response) {
  validateTaskId(request.params.id)
  const task = await Task.findByIdAndUpdate(
    request.params.id,
    parseTaskData(request.body, true),
    { new: true, runValidators: true },
  )

  if (!task) {
    throw createHttpError(404, 'Task not found.')
  }

  return response.json({ message: 'Task updated successfully.', task })
}

async function deleteTask(request, response) {
  validateTaskId(request.params.id)
  const task = await Task.findByIdAndDelete(request.params.id)

  if (!task) {
    throw createHttpError(404, 'Task not found.')
  }

  return response.status(204).end()
}

module.exports = { listTasks, getTask, createTask, updateTask, deleteTask }