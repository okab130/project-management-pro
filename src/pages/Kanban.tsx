import React, { useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  ToggleButton,
  ToggleButtonGroup
} from '@mui/material';
import { 
  DndContext, 
  closestCenter, 
  PointerSensor, 
  useSensor, 
  useSensors
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  query,
  where,
  Timestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Task, Issue, Project, TaskStatus } from '../types';

type ItemType = 'tasks' | 'issues' | 'both';
type KanbanItem = (Task | Issue) & { type: 'task' | 'issue' };

interface SortableCardProps {
  item: KanbanItem;
}

const SortableCard: React.FC<SortableCardProps> = ({ item }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      sx={{
        mb: 2,
        cursor: 'grab',
        '&:active': { cursor: 'grabbing' },
        '&:hover': { boxShadow: 3 }
      }}
    >
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="subtitle1" fontWeight="bold">
            {item.name}
          </Typography>
          <Chip
            label={item.type === 'task' ? 'タスク' : 'Issue'}
            size="small"
            color={item.type === 'task' ? 'primary' : 'secondary'}
          />
        </Box>
        {item.detail && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {item.detail.length > 80 ? item.detail.substring(0, 80) + '...' : item.detail}
          </Typography>
        )}
        <Typography variant="caption" color="text.secondary">
          期限: {item.endDate.toLocaleDateString('ja-JP')}
        </Typography>
      </CardContent>
    </Card>
  );
};

interface DroppableColumnProps {
  id: TaskStatus;
  title: string;
  items: KanbanItem[];
  count: number;
}

const DroppableColumn: React.FC<DroppableColumnProps> = ({ id, title, items, count }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: id,
  });

  return (
    <Paper
      ref={setNodeRef}
      sx={{
        flex: 1,
        minWidth: 300,
        p: 2,
        bgcolor: isOver ? 'action.hover' : 'grey.50',
        transition: 'background-color 0.2s',
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6">
          {title}
        </Typography>
        <Chip label={count} size="small" />
      </Box>

      <SortableContext
        items={items.map(item => item.id)}
        strategy={verticalListSortingStrategy}
      >
        <Box sx={{ minHeight: 400 }}>
          {items.length === 0 ? (
            <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 4 }}>
              ここにドロップ
            </Typography>
          ) : (
            items.map((item) => (
              <SortableCard key={item.id} item={item} />
            ))
          )}
        </Box>
      </SortableContext>
    </Paper>
  );
};

const Kanban: React.FC = () => {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [itemType, setItemType] = useState<ItemType>('both');
  const [items, setItems] = useState<{
    scheduled: KanbanItem[];
    'in-progress': KanbanItem[];
    completed: KanbanItem[];
  }>({
    scheduled: [],
    'in-progress': [],
    completed: []
  });
  const [error, setError] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  useEffect(() => {
    if (currentUser) {
      fetchProjects();
    }
  }, [currentUser]);

  useEffect(() => {
    if (selectedProjectId) {
      fetchItems();
    }
  }, [selectedProjectId, itemType]);

  const fetchProjects = async () => {
    try {
      const projectsRef = collection(db, 'projects');
      const q = query(projectsRef, where('members', 'array-contains', currentUser?.uid));
      const querySnapshot = await getDocs(q);
      
      const projectsList: Project[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        projectsList.push({
          id: doc.id,
          name: data.name,
          description: data.description,
          ownerId: data.ownerId,
          members: data.members,
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate()
        });
      });
      
      setProjects(projectsList);
      if (projectsList.length > 0) {
        setSelectedProjectId(projectsList[0].id);
      }
    } catch (err) {
      console.error('Error fetching projects:', err);
    }
  };

  const fetchItems = async () => {
    try {
      const allItems: KanbanItem[] = [];

      if (itemType === 'tasks' || itemType === 'both') {
        const tasksRef = collection(db, 'tasks');
        const q = query(tasksRef, where('projectId', '==', selectedProjectId));
        const querySnapshot = await getDocs(q);
        
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          allItems.push({
            id: doc.id,
            projectId: data.projectId,
            name: data.name,
            detail: data.detail,
            assignedTo: data.assignedTo,
            categoryId: data.categoryId,
            phase: data.phase || 'requirements',
            startDate: data.startDate?.toDate(),
            endDate: data.endDate?.toDate(),
            status: data.status,
            completedAt: data.completedAt?.toDate(),
            createdAt: data.createdAt?.toDate(),
            updatedAt: data.updatedAt?.toDate(),
            type: 'task'
          });
        });
      }

      if (itemType === 'issues' || itemType === 'both') {
        const issuesRef = collection(db, 'issues');
        const q = query(issuesRef, where('projectId', '==', selectedProjectId));
        const querySnapshot = await getDocs(q);
        
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          allItems.push({
            id: doc.id,
            projectId: data.projectId,
            name: data.name,
            detail: data.detail,
            assignedTo: data.assignedTo,
            categoryId: data.categoryId,
            phase: data.phase || 'requirements',
            startDate: data.startDate?.toDate(),
            endDate: data.endDate?.toDate(),
            status: data.status,
            completedAt: data.completedAt?.toDate(),
            createdAt: data.createdAt?.toDate(),
            updatedAt: data.updatedAt?.toDate(),
            type: 'issue'
          });
        });
      }

      const grouped = {
        scheduled: allItems.filter(item => item.status === 'scheduled'),
        'in-progress': allItems.filter(item => item.status === 'in-progress'),
        completed: allItems.filter(item => item.status === 'completed')
      };

      setItems(grouped);
    } catch (err) {
      console.error('Error fetching items:', err);
      setError('データの取得に失敗しました');
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    let newStatus: TaskStatus | null = null;
    if (overId === 'scheduled' || overId === 'in-progress' || overId === 'completed') {
      newStatus = overId as TaskStatus;
    } else {
      const overColumn = Object.keys(items).find(key =>
        items[key as TaskStatus].some(item => item.id === overId)
      ) as TaskStatus | undefined;
      newStatus = overColumn || null;
    }

    if (!newStatus) return;

    const item = [...items.scheduled, ...items['in-progress'], ...items.completed].find(
      i => i.id === activeId
    );

    if (!item || item.status === newStatus) return;

    try {
      const collectionName = item.type === 'task' ? 'tasks' : 'issues';
      const itemRef = doc(db, collectionName, item.id);
      
      await updateDoc(itemRef, {
        status: newStatus,
        updatedAt: Timestamp.now(),
        completedAt: newStatus === 'completed' ? Timestamp.now() : null
      });

      await fetchItems();
    } catch (err) {
      console.error('Error updating item:', err);
      setError('ステータスの更新に失敗しました');
    }
  };

  const getColumnTitle = (status: TaskStatus) => {
    switch (status) {
      case 'scheduled': return '予定';
      case 'in-progress': return '作業中';
      case 'completed': return '完了';
    }
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          カンバンボード
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <FormControl sx={{ minWidth: 300 }}>
            <InputLabel>プロジェクト</InputLabel>
            <Select
              value={selectedProjectId}
              label="プロジェクト"
              onChange={(e) => setSelectedProjectId(e.target.value)}
            >
              {projects.map((project) => (
                <MenuItem key={project.id} value={project.id}>
                  {project.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <ToggleButtonGroup
            value={itemType}
            exclusive
            onChange={(_, value) => value && setItemType(value)}
            aria-label="item type"
          >
            <ToggleButton value="both" aria-label="both">
              すべて
            </ToggleButton>
            <ToggleButton value="tasks" aria-label="tasks">
              タスクのみ
            </ToggleButton>
            <ToggleButton value="issues" aria-label="issues">
              Issueのみ
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <Box sx={{ display: 'flex', gap: 3, overflowX: 'auto' }}>
            <DroppableColumn 
              id="scheduled" 
              title={getColumnTitle('scheduled')}
              items={items.scheduled}
              count={items.scheduled.length}
            />
            <DroppableColumn 
              id="in-progress" 
              title={getColumnTitle('in-progress')}
              items={items['in-progress']}
              count={items['in-progress'].length}
            />
            <DroppableColumn 
              id="completed" 
              title={getColumnTitle('completed')}
              items={items.completed}
              count={items.completed.length}
            />
          </Box>
        </DndContext>
      </Box>
    </Container>
  );
};

export default Kanban;
