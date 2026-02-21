import React, { useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Alert,
  CircularProgress
} from '@mui/material';
import { collection, query, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { User } from '../types';

const UserManagement: React.FC = () => {
  const { userProfile } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const usersRef = collection(db, 'users');
      const q = query(usersRef);
      const querySnapshot = await getDocs(q);
      
      const usersList: User[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        usersList.push({
          id: doc.id,
          email: data.email,
          displayName: data.displayName,
          role: data.role,
          status: data.status,
          createdAt: data.createdAt?.toDate()
        });
      });
      
      setUsers(usersList);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('ユーザー情報の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (userId: string) => {
    try {
      setError('');
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        status: 'approved'
      });
      setSuccess('ユーザーを承認しました');
      fetchUsers();
    } catch (err) {
      console.error('Error approving user:', err);
      setError('承認に失敗しました');
    }
  };

  const handleReject = async (userId: string) => {
    try {
      setError('');
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        status: 'rejected'
      });
      setSuccess('ユーザーを却下しました');
      fetchUsers();
    } catch (err) {
      console.error('Error rejecting user:', err);
      setError('却下に失敗しました');
    }
  };

  const handleToggleRole = async (userId: string, currentRole: string) => {
    try {
      setError('');
      const newRole = currentRole === 'admin' ? 'member' : 'admin';
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        role: newRole
      });
      setSuccess(`ロールを${newRole === 'admin' ? '管理者' : 'メンバー'}に変更しました`);
      fetchUsers();
    } catch (err) {
      console.error('Error updating role:', err);
      setError('ロールの変更に失敗しました');
    }
  };

  if (userProfile?.role !== 'admin') {
    return (
      <Container>
        <Box sx={{ mt: 4 }}>
          <Alert severity="error">
            この機能は管理者のみアクセスできます
          </Alert>
        </Box>
      </Container>
    );
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  const pendingUsers = users.filter(u => u.status === 'pending');
  const approvedUsers = users.filter(u => u.status === 'approved');
  const rejectedUsers = users.filter(u => u.status === 'rejected');

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          ユーザー管理
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        {/* Pending Users */}
        <Paper sx={{ mb: 4, p: 2 }}>
          <Typography variant="h6" gutterBottom>
            承認待ちユーザー ({pendingUsers.length})
          </Typography>
          {pendingUsers.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              承認待ちのユーザーはいません
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>氏名</TableCell>
                    <TableCell>メールアドレス</TableCell>
                    <TableCell>登録日</TableCell>
                    <TableCell>アクション</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {pendingUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.displayName}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        {user.createdAt?.toLocaleDateString('ja-JP')}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="contained"
                          color="success"
                          size="small"
                          sx={{ mr: 1 }}
                          onClick={() => handleApprove(user.id)}
                        >
                          承認
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => handleReject(user.id)}
                        >
                          却下
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>

        {/* Approved Users */}
        <Paper sx={{ mb: 4, p: 2 }}>
          <Typography variant="h6" gutterBottom>
            承認済みユーザー ({approvedUsers.length})
          </Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>氏名</TableCell>
                  <TableCell>メールアドレス</TableCell>
                  <TableCell>ロール</TableCell>
                  <TableCell>登録日</TableCell>
                  <TableCell>アクション</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {approvedUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>{user.displayName}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Chip
                        label={user.role === 'admin' ? '管理者' : 'メンバー'}
                        color={user.role === 'admin' ? 'primary' : 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      {user.createdAt?.toLocaleDateString('ja-JP')}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => handleToggleRole(user.id, user.role)}
                      >
                        {user.role === 'admin' ? 'メンバーに変更' : '管理者に変更'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        {/* Rejected Users */}
        {rejectedUsers.length > 0 && (
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              却下されたユーザー ({rejectedUsers.length})
            </Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>氏名</TableCell>
                    <TableCell>メールアドレス</TableCell>
                    <TableCell>登録日</TableCell>
                    <TableCell>アクション</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rejectedUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.displayName}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        {user.createdAt?.toLocaleDateString('ja-JP')}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outlined"
                          color="success"
                          size="small"
                          onClick={() => handleApprove(user.id)}
                        >
                          承認
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}
      </Box>
    </Container>
  );
};

export default UserManagement;
