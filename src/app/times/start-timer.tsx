"use client";

import { Play } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

import { startTimer } from "./actions";

type ProjectOption = { id: string; label: string };
type TaskOption = { id: string; projectId: string; label: string };

/**
 * Control para iniciar el cronómetro eligiendo proyecto→tarea, sin necesidad de
 * abrir el detalle de la tarea. Permite a INTERNAL (que no accede al catálogo de
 * tareas) imputar tiempo con cronómetro; también es un atajo cómodo para ADMIN+.
 * Se detiene desde el indicador global de la barra superior.
 */
export function StartTimer({
  projects,
  tasks,
}: {
  projects: ProjectOption[];
  tasks: TaskOption[];
}) {
  const [projectId, setProjectId] = useState("");
  const [taskId, setTaskId] = useState("");

  const visibleTasks = useMemo(
    () => tasks.filter((task) => task.projectId === projectId),
    [tasks, projectId],
  );

  return (
    <form action={startTimer} className="flex flex-wrap items-end gap-3 p-4">
      <div className="grid gap-1.5">
        <Label htmlFor="st-project">Proyecto</Label>
        <Select
          id="st-project"
          value={projectId}
          onChange={(event) => {
            setProjectId(event.target.value);
            setTaskId("");
          }}
          className="min-w-56"
        >
          <option value="">Selecciona un proyecto</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="st-task">Tarea</Label>
        <Select
          id="st-task"
          name="taskId"
          value={taskId}
          onChange={(event) => setTaskId(event.target.value)}
          disabled={!projectId}
          className="min-w-56"
        >
          <option value="">
            {projectId ? "Selecciona una tarea" : "Elige un proyecto primero"}
          </option>
          {visibleTasks.map((task) => (
            <option key={task.id} value={task.id}>
              {task.label}
            </option>
          ))}
        </Select>
      </div>

      <Button type="submit" disabled={!taskId} className="gap-2">
        <Play className="size-4" />
        Iniciar cronómetro
      </Button>
    </form>
  );
}
