import { Server as SocketIOServer } from 'socket.io';

let ioInstance: SocketIOServer | null = null;

export function setSocketIO(io: SocketIOServer) {
  ioInstance = io;
}

export function getSocketIO(): SocketIOServer | null {
  return ioInstance;
}

export function broadcastToInstitution(institutionId: string | null, event: string, data: any) {
  if (!ioInstance) return;
  if (institutionId) {
    ioInstance.to(`inst_${institutionId}`).emit(event, data);
  } else {
    ioInstance.emit(event, data);
  }
}

export function broadcastToUser(userId: string, event: string, data: any) {
  if (!ioInstance) return;
  ioInstance.to(`user_${userId}`).emit(event, data);
}

export function broadcastLockdown(institutionId: string, data: any) {
  if (!ioInstance) return;
  ioInstance.to(`inst_${institutionId}`).emit('EMERGENCY_LOCKDOWN', data);
  // Also global broadcast
  ioInstance.emit('EMERGENCY_LOCKDOWN', data);
}
