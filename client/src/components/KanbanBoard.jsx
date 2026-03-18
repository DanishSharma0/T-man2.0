import React, { useMemo, useEffect, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import api from '../services/api';

// KanbanBoard: presentational but will fetch tasks and handle drag updates
// when `columns` / `onDragEnd` props are not provided by the parent.
function KanbanBoard({ columns: propColumns, onDragEnd: propOnDragEnd }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!propColumns) {
      let mounted = true;
      setLoading(true);
      api.get('/tasks')
        .then((r) => { if (mounted) setTasks(r.data || []); })
        .catch((e) => { console.error('Kanban load error', e); })
        .finally(() => { if (mounted) setLoading(false); });
      return () => { mounted = false; };
    }
  }, [propColumns]);

  const columns = useMemo(() => {
    if (propColumns) return propColumns;
    return [
      { id: 'Not Started', title: 'Not Started', items: tasks.filter(t => t.status === 'Not Started') },
      { id: 'In Progress', title: 'In Progress', items: tasks.filter(t => t.status === 'In Progress') },
      { id: 'Completed', title: 'Completed', items: tasks.filter(t => t.status === 'Completed') },
      { id: 'Pending', title: 'Pending', items: tasks.filter(t => t.status === 'Pending') }
    ];
  }, [propColumns, tasks]);

  const internalOnDragEnd = (result) => {
    if (propOnDragEnd) return propOnDragEnd(result);
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    // optimistic update locally
    setTasks(prev => {
      const copy = [...prev];
      const idx = copy.findIndex(t => String(t._id) === String(draggableId));
      if (idx !== -1) {
        copy[idx] = { ...copy[idx], status: destination.droppableId };
      }
      return copy;
    });

    api.patch(`/tasks/${draggableId}`, { status: destination.droppableId })
      .catch(err => {
        console.error(err);
        // revert by reloading from server
        api.get('/tasks').then(r => setTasks(r.data || [])).catch(console.error);
      });
  };

  if (!propColumns && loading) {
    return <div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading board...</div>;
  }

  return (
    <DragDropContext onDragEnd={internalOnDragEnd}>
      <div style={{ display: 'flex', gap: 16 }}>
        {columns.map(col => (
          <Droppable key={col.id} droppableId={col.id}>
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  padding: 12,
                  borderRadius: 8,
                  flex: 1,
                  minHeight: 200,
                }}
              >
                <h4>{col.title}</h4>
                {col.items.map((task, index) => (
                  <Draggable key={task._id} draggableId={String(task._id)} index={index}>
                    {(p) => (
                      <div
                        ref={p.innerRef}
                        {...p.draggableProps}
                        {...p.dragHandleProps}
                        className="card"
                        style={{ marginBottom: 8 }}
                      >
                        {task.title}
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        ))}
      </div>
    </DragDropContext>
  );
}

export default React.memo(KanbanBoard);
