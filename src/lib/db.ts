import { db } from './firebase';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  Timestamp, 
  serverTimestamp 
} from 'firebase/firestore';
import type { Project, Track } from './types';

export async function createProject(userId: string, name: string): Promise<string> {
  const projectsRef = collection(db, 'projects');
  
  const newProject = {
    userId,
    name,
    tracks: [],
    status: 'In Progress',
    createdAt: serverTimestamp(), // Firebase server timestamp
  };

  const docRef = await addDoc(projectsRef, newProject);
  return docRef.id;
}

export async function getUserProjects(userId: string): Promise<Project[]> {
  const projectsRef = collection(db, 'projects');
  const q = query(projectsRef, where("userId", "==", userId));
  
  const querySnapshot = await getDocs(q);
  
  const projects: Project[] = [];
  querySnapshot.forEach((doc) => {
    const data = doc.data();
    
    // Convert Firestore Timestamp to string or Date as needed for the UI
    let createdAt = new Date().toISOString();
    if (data.createdAt instanceof Timestamp) {
        createdAt = data.createdAt.toDate().toISOString().split('T')[0];
    } else if (data.createdAt) {
         createdAt = new Date().toISOString().split('T')[0];
    }

    projects.push({
      id: doc.id,
      name: data.name,
      tracks: data.tracks || [],
      status: data.status,
      createdAt: createdAt,
    } as Project);
  });
  
  return projects;
}

export async function getProject(projectId: string): Promise<Project | null> {
  const docRef = doc(db, 'projects', projectId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const data = docSnap.data();
    
    let createdAt = new Date().toISOString();
    if (data.createdAt instanceof Timestamp) {
        createdAt = data.createdAt.toDate().toISOString().split('T')[0];
    } else if (data.createdAt) {
        createdAt = new Date().toISOString().split('T')[0];
    }

    return {
      id: docSnap.id,
      name: data.name,
      tracks: data.tracks || [],
      status: data.status,
      createdAt: createdAt,
    } as Project;
  } else {
    return null;
  }
}

export async function addTrackToProject(projectId: string, track: Track): Promise<void> {
  const docRef = doc(db, 'projects', projectId);
  await updateDoc(docRef, {
    tracks: arrayUnion(track)
  });
}
