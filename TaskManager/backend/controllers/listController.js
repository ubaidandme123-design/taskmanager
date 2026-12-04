
import mongoose from "mongoose";
import List from "../models/List.js";
import Task from "../models/Task.js";

// CREATE LIST
export const createList = async (req, res) => {
  try {
    const name = req.body.name?.trim();

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "List name is required."
      });
    }

    if (name.length > 60) {
      return res.status(400).json({
        success: false,
        message: "List name cannot exceed 60 characters."
      });
    }

    const list = await List.create({
      userId: req.user.userId,
      name
    });

    return res.status(201).json({
      success: true,
      message: "List created successfully.",
      list
    });
  } catch (error) {
    console.error("Create list error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not create list."
    });
  }
};

// GET USER LISTS
export const getLists = async (req, res) => {
  try {
    const lists = await List.find({
      userId: req.user.userId
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      lists
    });
  } catch (error) {
    console.error("Get lists error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load lists."
    });
  }
};

// UPDATE LIST
export const updateList = async (req, res) => {
  try {
    const name = req.body.name?.trim();

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "New list name is required."
      });
    }

    if (name.length > 60) {
      return res.status(400).json({
        success: false,
        message: "List name cannot exceed 60 characters."
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid list ID."
      });
    }

    const list = await List.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId
      },
      { name },
      {
        new: true,
        runValidators: true
      }
    );

    if (!list) {
      return res.status(404).json({
        success: false,
        message: "List not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "List updated successfully.",
      list
    });
  } catch (error) {
    console.error("Update list error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not update list."
    });
  }
};

// DELETE LIST AND ITS TASKS
export const deleteList = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid list ID."
      });
    }

    const list = await List.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!list) {
      return res.status(404).json({
        success: false,
        message: "List not found."
      });
    }

    await Task.deleteMany({
      listId: list._id,
      userId: req.user.userId
    });

    return res.status(200).json({
      success: true,
      message: "List and its tasks deleted successfully."
    });
  } catch (error) {
    console.error("Delete list error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not delete list."
    });
  }
};
