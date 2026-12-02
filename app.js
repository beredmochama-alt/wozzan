const tasks = [
  { id: "check-in", category: "DAILY HABIT", title: "Check in for the day", description: "Start your visit with a little hello.", reward: 25, icon: "✦" },
  { id: "explore", category: "EXPLORE", title: "Explore Wozzan", description: "Take a look around your demo dashboard.", reward: 40, icon: "⌕" },
  { id: "game", category: "JUST FOR FUN", title: "Try a demo game", description: "Play one simulated game with demo credits.", reward: 35, icon: "♧" }
];

const state = {
  balance: 750,
  completedTasks: new Set(),
  gamesPlayed: 0,
  activity: []
};

const pageNames = { home: "Overview", earn: "Earn credits", play: "Play games", wallet: "My wallet" };
let selectedCoinSide = "heads";
let selectedLuckyNumber = "1";

function updateBalances() {
  document.querySelector("#balance-value").textContent = state.balance.toLocaleString();
  document.querySelector("#wallet-balance").textContent = state.balance.toLocaleString();
  document.querySelector("#tasks-completed").textContent = state.completedTasks.size;
  document.querySelector("#games-played").textContent = state.gamesPlayed;
  document.querySelector("#task-progress").style.width = `${(state.completedTasks.size / tasks.length) * 100}%`;
  document.querySelector("#earn-available").textContent = tasks.length - state.completedTasks.size;
}

function taskMarkup(task, compact) {
  const completed = state.completedTasks.has(task.id);
  if (compact) {
    return `<article class="task-preview">
      <div class="task-preview-top"><span class="task-kind">${task.category}</span><span class="task-reward">+${task.reward} credits</span></div>
      <h3>${task.title}</h3><p>${task.description}</p>
      <a href="#earn" data-page="earn" class="text-link">${completed ? "Completed" : "Try this task"} <span aria-hidden="true">→</span></a>
    </article>`;
  }
  const locked = task.id === "game" && state.gamesPlayed === 0;
  return `<article class="task-row">
    <div class="task-row-icon" aria-hidden="true">${task.icon}</div>
    <div class="task-row-copy"><h3>${task.title}</h3><p>${task.description} · ${task.category.toLowerCase()}</p></div>
    <div class="task-row-meta"><span class="task-row-reward">+${task.reward} demo credits</span>
      <button class="button ${completed ? "completed" : "button-primary"}" type="button" data-task="${task.id}" ${completed || locked ? "disabled" : ""}>${completed ? "✓ Done" : locked ? "Play a game first" : "Complete"}</button>
    </div>
  </article>`;
}

function renderTasks() {
  document.querySelector("#home-task-list").innerHTML = tasks.map(task => taskMarkup(task, true)).join("");
  document.querySelector("#all-task-list").innerHTML = tasks.map(task => taskMarkup(task, false)).join("");
}

function renderActivity() {
  const list = document.querySelector("#activity-list");
  if (state.activity.length === 0) {
    list.innerHTML = '<div class="activity-empty">No activity yet. Complete a task or try a demo game.</div>';
    return;
  }
  list.innerHTML = state.activity.map(item => `<div class="activity-entry">
    <span class="activity-entry-icon ${item.amount < 0 ? "debit" : ""}" aria-hidden="true">${item.icon}</span>
    <span class="activity-entry-copy"><strong>${item.title}</strong><span>${item.description}</span></span>
    <span class="activity-amount ${item.amount < 0 ? "debit" : ""}">${item.amount > 0 ? "+" : ""}${item.amount} credits</span>
  </div>`).join("");
}

function addActivity(title, description, amount, icon) {
  state.activity.unshift({ title, description, amount, icon });
  renderActivity();
}

function showPage(page) {
  if (!pageNames[page]) return;
  if (window.location.hash !== `#${page}`) window.history.pushState(null, "", `#${page}`);
  document.querySelectorAll(".page-section").forEach(section => {
    section.classList.toggle("active", section.dataset.section === page);
  });
  document.querySelectorAll("[data-page]").forEach(link => {
    const active = link.dataset.page === page;
    link.classList.toggle("active", active);
    if (link.matches("a.nav-link, a.mobile-nav-link")) {
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  });
  document.querySelector("#page-breadcrumb").textContent = pageNames[page];
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function completeTask(id) {
  const task = tasks.find(item => item.id === id);
  if (!task || state.completedTasks.has(id) || (id === "game" && state.gamesPlayed === 0)) return;
  state.completedTasks.add(id);
  state.balance += task.reward;
  addActivity(task.title, "Task reward · demo credits", task.reward, task.icon);
  renderTasks();
  updateBalances();
}

function playGame(game) {
  const card = document.querySelector(`[data-game="${game}"]`);
  const result = card.querySelector(".game-result");
  const stake = Number(card.querySelector(".stake-select").value);
  if (!Number.isInteger(stake) || stake <= 0 || state.balance < stake) {
    result.textContent = "Not enough demo credits for that stake. Try a smaller amount or complete a task.";
    result.classList.add("loss");
    return;
  }

  state.balance -= stake;
  state.gamesPlayed += 1;
  let outcome;
  let net;
  if (game === "coin") {
    const landed = Math.random() < 0.5 ? "heads" : "tails";
    const won = landed === selectedCoinSide;
    const payout = won ? Math.floor(stake * 1.9) : 0;
    net = payout - stake;
    outcome = `It landed ${landed}. ${won ? `You won ${payout} demo credits!` : `You used ${stake} demo credits this round.`}`;
  } else if (game === "number") {
    const drawn = String(Math.floor(Math.random() * 3) + 1);
    const won = drawn === selectedLuckyNumber;
    const payout = won ? stake * 2 : 0;
    net = payout - stake;
    outcome = `The draw was ${drawn}. ${won ? `You won ${payout} demo credits!` : `You used ${stake} demo credits this round.`}`;
  } else {
    const payout = [0, 10, 20, 50][Math.floor(Math.random() * 4)];
    net = payout - stake;
    outcome = payout > 0 ? `The wheel landed on ${payout}. You received ${payout} demo credits!` : `The wheel landed on 0. You used ${stake} demo credits this round.`;
  }
  state.balance += Math.max(0, stake + net);
  const balanceChange = net;
  result.textContent = `${outcome} Net session change: ${net > 0 ? "+" : ""}${net} demo credits. Play credits only — no cash value.`;
  result.classList.toggle("loss", balanceChange <= 0);
  addActivity(`${game === "coin" ? "Heads or tails" : game === "number" ? "Pick a number" : "Lucky spin"} · ${balanceChange > 0 ? "won" : "played"}`,
    "Simulated game · demo credits", balanceChange, balanceChange > 0 ? "↗" : "↘");
  renderTasks();
  updateBalances();
}

document.addEventListener("click", event => {
  const pageLink = event.target.closest("[data-page]");
  if (pageLink) {
    event.preventDefault();
    showPage(pageLink.dataset.page);
    return;
  }
  const taskButton = event.target.closest("[data-task]");
  if (taskButton) {
    completeTask(taskButton.dataset.task);
    return;
  }
  const gameButton = event.target.closest("[data-play]");
  if (gameButton) {
    playGame(gameButton.dataset.play);
    return;
  }
  const choice = event.target.closest(".choice-button");
  if (choice) {
    selectedCoinSide = choice.dataset.choice;
    choice.closest(".choice-buttons").querySelectorAll(".choice-button").forEach(button => button.classList.toggle("selected", button === choice));
    return;
  }
  const numberChoice = event.target.closest(".number-button");
  if (numberChoice) {
    selectedLuckyNumber = numberChoice.dataset.choice;
    numberChoice.closest(".number-buttons").querySelectorAll(".number-button").forEach(button => button.classList.toggle("selected", button === numberChoice));
    return;
  }
  if (event.target.closest(".notice-close")) {
    document.querySelector(".demo-notice").hidden = true;
  }
});

window.addEventListener("hashchange", () => {
  const page = window.location.hash.slice(1);
  if (pageNames[page]) showPage(page);
});
window.addEventListener("popstate", () => {
  const page = window.location.hash.slice(1);
  if (pageNames[page]) showPage(page);
});

document.querySelector("#welcome-date").textContent = new Intl.DateTimeFormat("en", {
  weekday: "long", month: "long", day: "numeric"
}).format(new Date()).toUpperCase();
document.querySelectorAll(".game-result").forEach(result => {
  result.textContent = "";
});
const initialPage = window.location.hash.slice(1);
if (pageNames[initialPage]) showPage(initialPage);
renderTasks();
renderActivity();
updateBalances();
