class Task {
  constructor(title, description, color, date, status, budget) {
    this.title = title;
    this.description = description;
    this.color = color;
    this.date = date;
    this.status = status;
    this.budget = Number(budget || 0);
    // Owner of the task (used for filtering)
    this.name = "Nana";
  }
}
