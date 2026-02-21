import React, { useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Chip
} from '@mui/material';
import {
  collection,
  getDocs,
  query,
  where
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Task, Issue, Project, TaskStatus } from '../types';

type ItemType = 'tasks' | 'issues' | 'both';
type GanttItem = (Task | Issue) & { type: 'task' | 'issue' };

const Gantt: React.FC = () => {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [itemType, setItemType] = useState<ItemType>('both');
  const [items, setItems] = useState<GanttItem[]>([]);
  const [error, setError] = useState('');
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date } | null>(null);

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
      const allItems: GanttItem[] = [];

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

      // Sort by start date
      allItems.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

      // Calculate date range
      if (allItems.length > 0) {
        const minDate = new Date(Math.min(...allItems.map(item => item.startDate.getTime())));
        const maxDate = new Date(Math.max(...allItems.map(item => item.endDate.getTime())));
        setDateRange({ start: minDate, end: maxDate });
      }

      setItems(allItems);
    } catch (err) {
      console.error('Error fetching items:', err);
      setError('データの取得に失敗しました');
    }
  };

  const getStatusColor = (status: TaskStatus): string => {
    switch (status) {
      case 'scheduled': return '#0088FE';
      case 'in-progress': return '#00C49F';
      case 'completed': return '#FFBB28';
      default: return '#CCCCCC';
    }
  };

  const getStatusLabel = (status: TaskStatus): string => {
    switch (status) {
      case 'scheduled': return '予定';
      case 'in-progress': return '作業中';
      case 'completed': return '完了';
      default: return status;
    }
  };

  const getDaysInRange = (): Date[] => {
    if (!dateRange) return [];
    
    const days: Date[] = [];
    const current = new Date(dateRange.start);
    current.setHours(0, 0, 0, 0);
    
    while (current <= dateRange.end) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  };

  const getBarPosition = (item: GanttItem): { left: number; width: number } => {
    if (!dateRange) return { left: 0, width: 0 };
    
    const totalDays = Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const startOffset = Math.ceil((item.startDate.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24));
    const duration = Math.ceil((item.endDate.getTime() - item.startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    const left = (startOffset / totalDays) * 100;
    const width = (duration / totalDays) * 100;
    
    return { left, width };
  };

  const days = getDaysInRange();

  return (
    <Container maxWidth="xl">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          ガントチャート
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

        {items.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary">
              タスク・Issueがありません
            </Typography>
          </Paper>
        ) : (
          <Paper sx={{ p: 2, overflowX: 'auto' }}>
            {/* Legend */}
            <Box sx={{ display: 'flex', gap: 2, mb: 2, justifyContent: 'flex-end' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Box sx={{ width: 20, height: 20, bgcolor: getStatusColor('scheduled') }} />
                <Typography variant="caption">予定</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Box sx={{ width: 20, height: 20, bgcolor: getStatusColor('in-progress') }} />
                <Typography variant="caption">作業中</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Box sx={{ width: 20, height: 20, bgcolor: getStatusColor('completed') }} />
                <Typography variant="caption">完了</Typography>
              </Box>
            </Box>

            <Box sx={{ minWidth: 1200 }}>
              {/* Header with dates */}
              <Box sx={{ display: 'flex', borderBottom: 2, borderColor: 'divider' }}>
                <Box sx={{ width: 250, flexShrink: 0, p: 1, fontWeight: 'bold', borderRight: 1, borderColor: 'divider' }}>
                  タスク / Issue
                </Box>
                <Box sx={{ flex: 1, display: 'flex' }}>
                  {days.map((day, index) => (
                    <Box
                      key={index}
                      sx={{
                        flex: 1,
                        p: 1,
                        textAlign: 'center',
                        fontSize: '0.75rem',
                        borderRight: 1,
                        borderColor: 'divider',
                        bgcolor: day.getDay() === 0 || day.getDay() === 6 ? 'grey.100' : 'transparent'
                      }}
                    >
                      {day.getMonth() + 1}/{day.getDate()}
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Gantt rows */}
              {items.map((item) => {
                const { left, width } = getBarPosition(item);
                return (
                  <Box
                    key={item.id}
                    sx={{
                      display: 'flex',
                      borderBottom: 1,
                      borderColor: 'divider',
                      '&:hover': { bgcolor: 'action.hover' }
                    }}
                  >
                    <Box
                      sx={{
                        width: 250,
                        flexShrink: 0,
                        p: 1,
                        borderRight: 1,
                        borderColor: 'divider',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                      }}
                    >
                      <Chip
                        label={item.type === 'task' ? 'T' : 'I'}
                        size="small"
                        color={item.type === 'task' ? 'primary' : 'secondary'}
                        sx={{ width: 30 }}
                      />
                      <Typography variant="body2" noWrap sx={{ flex: 1 }}>
                        {item.name}
                      </Typography>
                    </Box>
                    <Box sx={{ flex: 1, position: 'relative', minHeight: 40 }}>
                      <Box
                        sx={{
                          position: 'absolute',
                          left: `${left}%`,
                          width: `${width}%`,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          height: 24,
                          bgcolor: getStatusColor(item.status),
                          borderRadius: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontSize: '0.75rem',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          '&:hover': {
                            opacity: 0.8
                          }
                        }}
                        title={`${item.name}\n${item.startDate.toLocaleDateString()} - ${item.endDate.toLocaleDateString()}\nステータス: ${getStatusLabel(item.status)}`}
                      >
                        {width > 10 && getStatusLabel(item.status)}
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Paper>
        )}
      </Box>
    </Container>
  );
};

export default Gantt;
