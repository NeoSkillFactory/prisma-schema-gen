export interface Post {
  id: string;
  title: string;
  content: string;
  published: boolean;
  userId: string;
  createdAt: Date;
  comments: Comment[];
}
