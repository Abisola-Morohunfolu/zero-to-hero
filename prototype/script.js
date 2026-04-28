const chips = document.querySelectorAll(".filter-chip");
const screens = document.querySelectorAll(".screen-card");

function applyFilter(filter) {
  screens.forEach((screen) => {
    const audience = screen.dataset.audience;
    const shouldShow = filter === "all" || audience === filter;
    screen.classList.toggle("is-hidden", !shouldShow);
  });

  chips.forEach((chip) => {
    chip.classList.toggle("is-active", chip.dataset.filter === filter);
  });
}

chips.forEach((chip) => {
  chip.addEventListener("click", () => applyFilter(chip.dataset.filter));
});

applyFilter("all");
