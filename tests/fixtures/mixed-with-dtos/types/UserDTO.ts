export interface UserDTO {
  name: string;
  email: string;
}

export type CreateUserInput = Pick<UserDTO, "name" | "email">;
