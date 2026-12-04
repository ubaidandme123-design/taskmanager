
import mongoose from "mongoose";
import Task from "../models/Task.js";
import List from "../models/List.js";

// CREATE TASK
export const createTask = async (req, res) => {
  try {
    const { listId, title, description, priority } = req.body;

    if (!mongoose.isValidObjectId(listId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid list ID."
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Task title is required."
      });
    }

    if (title.trim().length > 150) {
      return res.status(400).json({
        success: false,
        message: "Task title cannot exceed 150 characters."
      });
    }

    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Task description must be text."
      });
    }

    if (
      description &&
      description.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Task description cannot exceed 1000 characters."
      });
    }

    const allowedPriorities = ["Low", "Medium", "High"];

    if (
      priority !== undefined &&
      !allowedPriorities.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority."
      });
    }

    const list = await List.findOne({
      _id: listId,
      userId: req.user.userId
    });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: "List not found."
      });
    }

    const task = await Task.create({
      userId: req.user.userId,
      listId,
      title: title.trim(),
      description: description?.trim() || "",
      priority: priority || "Medium"
    });

    return res.status(201).json({
      success: true,
      message: "Task created successfully.",
      task
    });
  } catch (error) {
    console.error("Create task error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not create task."
    });
  }
};

// GET USER TASKS
export const getTasks = async (req, res) => {
  try {
    const filter = {
      userId: req.user.userId
    };

    if (req.query.listId) {
      if (!mongoose.isValidObjectId(req.query.listId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid list ID."
        });
      }

      const list = await List.findOne({
        _id: req.query.listId,
        userId: req.user.userId
      });

      if (!list) {
        return res.status(404).json({
          success: false,
          message: "List not found."
        });
      }

      filter.listId = req.query.listId;
    }

    const tasks = await Task.find(filter).sort({
      createdAt: -1
    });

    return res.status(200).json({
      success: true,
      tasks
    });
  } catch (error) {
    console.error("Get tasks error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load tasks."
    });
  }
};

// UPDATE TASK
export const updateTask = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID."
      });
    }

    const allowedFields = [
      "title",
      "description",
      "priority",
      "completed"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (
        Object.prototype.hasOwnProperty.call(req.body, field)
      ) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid update information provided."
      });
    }

    if (updates.title !== undefined) {
      if (
        typeof updates.title !== "string" ||
        !updates.title.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Task title is invalid."
        });
      }

      updates.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      if (
        typeof updates.description !== "string" ||
        updates.description.length > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Task description is invalid."
        });
      }

      updates.description = updates.description.trim();
    }

    if (
      updates.priority !== undefined &&
      !["Low", "Medium", "High"].includes(updates.priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority."
      });
    }

    if (
      updates.completed !== undefined &&
      typeof updates.completed !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task completion status."
      });
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task updated successfully.",
      task
    });
  } catch (error) {
    console.error("Update task error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not update task."
    });
  }
};

// DELETE TASK
export const deleteTask = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID."
      });
    }

    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully."
    });
  } catch (error) {
    console.error("Delete task error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not delete task."
    });
  }
};
