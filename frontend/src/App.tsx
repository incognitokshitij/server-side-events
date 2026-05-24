import { useRef, useState } from "react";
import { Button, Card, List, Progress, Space, Tag } from "antd";

type LogEntry = { percent: number; message: string };
type Status = "idle" | "streaming" | "done";

function App() {
  const [percent, setPercent] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const esRef = useRef<EventSource | null>(null);

  const startJob = async () => {
    esRef.current?.close();
    setPercent(0);
    setLogs([]);
    setStatus("streaming");

    const res = await fetch("/jobs", { method: "POST" });
    const { jobId } = await res.json();

    const es = new EventSource(`/jobs/${jobId}/stream`);
    esRef.current = es;

    es.addEventListener("progress", (e) => {
      const data: LogEntry = JSON.parse((e as MessageEvent).data);
      setPercent(data.percent);
      setLogs((prev) => [...prev, data]);
    });

    es.addEventListener("done", () => {
      setStatus("done");
      es.close();
    });

    es.onerror = () => {
      setStatus("idle");
      es.close();
    };
  };

  const statusColor =
    status === "streaming" ? "blue" : status === "done" ? "green" : "default";

  return (
    <div style={{ maxWidth: 600, margin: "40px auto", padding: 16 }}>
      <Card
        title="SSE Job Progress"
        extra={<Tag color={statusColor}>{status}</Tag>}
      >
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          <Button
            type="primary"
            block
            onClick={startJob}
            disabled={status === "streaming"}
          >
            Start Job
          </Button>
          <Progress
            percent={percent}
            status={status === "done" ? "success" : "active"}
          />
          <List
            bordered
            size="small"
            style={{ maxHeight: 320, overflowY: "auto" }}
            dataSource={logs}
            locale={{ emptyText: "No progress yet" }}
            renderItem={(log, i) => (
              <List.Item key={i}>
                <Tag color="blue">{log.percent}%</Tag>
                {log.message}
              </List.Item>
            )}
          />
        </Space>
      </Card>
    </div>
  );
}

export default App;
