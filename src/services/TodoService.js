import { api } from "./authClient";

const API_BASE_URL = "/api/v1/todos";

const TodoService = {
  getTodosByClientId: (clientId) => {
    return api.get(`${API_BASE_URL}/client/${clientId}`);
  },

  createTodo: (clientId, todoData) => {
    return api.post(`${API_BASE_URL}/client/${clientId}`, todoData);
  },

  updateTodo: (todoId, todoData) => {
    return api.put(`${API_BASE_URL}/${todoId}`, todoData);
  },

  toggleTodoDone: (todoId, done) => {
    return api.patch(`${API_BASE_URL}/${todoId}/status`, { done });
  },

  deleteTodo: (todoId) => {
    return api.delete(`${API_BASE_URL}/${todoId}`);
  },
};

export default TodoService;