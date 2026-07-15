"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type ZoneId = "urgent-important" | "urgent-not-important" | "not-urgent-important" | "not-urgent-not-important";

type Task = {
  id: string;
  title: string;
  zone: ZoneId;
  done: boolean;
};

const zones: { id: ZoneId; title: string; note: string; color: string }[] = [
  { id: "urgent-important", title: "緊急で大切", note: "いま、はじめよう", color: "coral" },
  { id: "urgent-not-important", title: "緊急だけど大切ではない", note: "だれかにたのめるかな？", color: "sun" },
  { id: "not-urgent-important", title: "緊急ではないけど大切", note: "いつやるか決めよう", color: "mint" },
  { id: "not-urgent-not-important", title: "緊急でも大切でもない", note: "あとで考えてみよう", color: "lavender" },
];

const storageKey = "yonshougen-tasks-v1";

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [zone, setZone] = useState<ZoneId>("urgent-important");
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let restoredTasks: Task[] = [];
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) restoredTasks = JSON.parse(saved);
    } catch { /* Keep the fresh empty board if saved data is damaged. */ }

    const restoreTimer = window.setTimeout(() => {
      setTasks(restoredTasks);
      setIsReady(true);
    }, 0);
    return () => window.clearTimeout(restoreTimer);
  }, []);

  useEffect(() => {
    if (isReady) window.localStorage.setItem(storageKey, JSON.stringify(tasks));
  }, [tasks, isReady]);

  const openCount = useMemo(() => tasks.filter((task) => !task.done).length, [tasks]);

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim().slice(0, 80);
    if (!cleanTitle) return;
    setTasks((current) => [
      { id: crypto.randomUUID(), title: cleanTitle, zone, done: false },
      ...current,
    ]);
    setTitle("");
  }

  function toggleTask(id: string) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, done: !task.done } : task));
  }

  function moveTask(id: string, nextZone: ZoneId) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, zone: nextZone } : task));
  }

  function removeTask(id: string) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  return (
    <main className="page-shell">
      <div className="notebook-lines" aria-hidden="true" />
      <section className="hero" aria-labelledby="page-title">
        <p className="eyebrow">きょうの やることを ならべよう</p>
        <h1 id="page-title">4つのマスで<br />やること整理</h1>
        <p className="intro">「いそぐ？」と「大切？」を考えて、やることにぴったりの場所をえらぼう。</p>
        <div className="count-badge" aria-live="polite"><span>{openCount}</span>こ のこっているよ</div>
      </section>

      <section className="add-panel" aria-labelledby="add-title">
        <div className="add-heading">
          <span className="step-number">1</span>
          <h2 id="add-title">やることを書こう</h2>
        </div>
        <form onSubmit={addTask} className="task-form">
          <label className="sr-only" htmlFor="task-title">やること</label>
          <input id="task-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} placeholder="たとえば、しゅくだいをする" autoComplete="off" />
          <label className="select-label" htmlFor="task-zone"><span className="step-number small">2</span> 置く場所をえらぼう</label>
          <select id="task-zone" value={zone} onChange={(event) => setZone(event.target.value as ZoneId)}>
            {zones.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          <button className="add-button" type="submit">この場所に 置く</button>
        </form>
      </section>

      <section className="board-section" aria-label="タスクを整理する4つの領域">
        <div className="axis-label vertical">大切 <span>↑</span></div>
        <div className="axis-label horizontal">← 緊急ではない　　緊急 →</div>
        <div className="board">
          {zones.map((item) => {
            const zoneTasks = tasks.filter((task) => task.zone === item.id);
            return (
              <article className={`zone-card ${item.color}`} key={item.id} aria-labelledby={`${item.id}-title`}>
                <header>
                  <div>
                    <p className="zone-kicker">{item.note}</p>
                    <h2 id={`${item.id}-title`}>{item.title}</h2>
                  </div>
                  <span className="zone-count">{zoneTasks.length}</span>
                </header>
                <div className="task-list">
                  {zoneTasks.length === 0 ? <p className="empty-note">ここに置くものは<br />まだないよ</p> : zoneTasks.map((task) => (
                    <div className={`task-card ${task.done ? "done" : ""}`} key={task.id}>
                      <button className="check-button" type="button" onClick={() => toggleTask(task.id)} aria-label={`${task.title}を${task.done ? "未完了" : "完了"}にする`}>
                        {task.done ? "✓" : ""}
                      </button>
                      <p>{task.title}</p>
                      <div className="task-tools">
                        <label className="sr-only" htmlFor={`move-${task.id}`}>タスクの場所を変える</label>
                        <select id={`move-${task.id}`} value={task.zone} onChange={(event) => moveTask(task.id, event.target.value as ZoneId)} aria-label={`${task.title}の場所を変える`}>
                          {zones.map((option) => <option key={option.id} value={option.id}>{option.title}</option>)}
                        </select>
                        <button className="delete-button" type="button" onClick={() => removeTask(task.id)} aria-label={`${task.title}を消す`}>消す</button>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <aside className="tip" aria-label="使い方"><strong>できたら丸をつけよう。</strong> やることの場所は、あとから変えても大丈夫！</aside>
    </main>
  );
}
