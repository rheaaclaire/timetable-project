const express = require("express");
const router = express.Router();

const {
  getPlannerEntriesController,
  savePlannerEntryController,
  deletePlannerEntryController
} = require("../controllers/plannerController");

router.get("/", getPlannerEntriesController);
router.post("/", savePlannerEntryController);
router.delete("/:id", deletePlannerEntryController);

module.exports = router;