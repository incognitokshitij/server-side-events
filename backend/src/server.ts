import express, { Request, Response } from "express";

const PORT = 8080;
const app = express();

type Job = { id: string; percent: number };
const jobs = new Map<string, Job>();

app.post("/jobs", (_req: Request, res: Response) => {
  const id = Math.random().toString(36).slice(2, 8);
  jobs.set(id, { id, percent: 0 });
  console.log(`Job ${id} created`);
  res.json({ jobId: id });
});

app.get("/jobs/:id/stream", (req: Request, res: Response) => {
  const job = jobs.get(req.params.id);
  if (!job) {
    res.status(404).end();
    return;
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const send = (event: string, data: object) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  console.log(`Client subscribed to job ${job.id}`);

  const interval = setInterval(() => {
    job.percent += 10;
    send("progress", {
      percent: job.percent,
      message: `Step ${job.percent / 10}/10 done`,
    });

    if (job.percent >= 100) {
      send("done", { message: "Job complete!" });
      clearInterval(interval);
      res.end();
      jobs.delete(job.id);
      console.log(`Job ${job.id} finished`);
    }
  }, 500);

  req.on("close", () => {
    clearInterval(interval);
    console.log(`Client disconnected from job ${job.id}`);
  });
});

app.listen(PORT, () => {
  console.log(`SSE server running on http://localhost:${PORT}`);
});
