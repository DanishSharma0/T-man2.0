// Form validation utilities

export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const validatePassword = (password) => {
  if (!password || password.trim() === '') {
    return { valid: false, message: 'Password is required' };
  }
  return { valid: true, message: '' };
};

export const validateName = (name) => {
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { valid: false, message: 'Name must be at least 2 characters' };
  }
  if (trimmed.length > 50) {
    return { valid: false, message: 'Name must be less than 50 characters' };
  }
  if (!/^[a-zA-Z\s'-]+$/.test(trimmed)) {
    return { valid: false, message: 'Name contains invalid characters' };
  }
  return { valid: true, message: '' };
};

export const validateTitle = (title) => {
  const trimmed = title.trim();
  if (trimmed.length < 3) {
    return { valid: false, message: 'Title must be at least 3 characters' };
  }
  if (trimmed.length > 100) {
    return { valid: false, message: 'Title must be less than 100 characters' };
  }
  return { valid: true, message: '' };
};

export const validateDescription = (description) => {
  if (description.length > 500) {
    return { valid: false, message: 'Description must be less than 500 characters' };
  }
  return { valid: true, message: '' };
};

export const validateDueDate = (dueDate) => {
  if (!dueDate) {
    return { valid: false, message: 'Due date is required' };
  }
  const selectedDate = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (selectedDate < today) {
    return { valid: false, message: 'Due date cannot be in the past' };
  }
  return { valid: true, message: '' };
};

export const validateRequired = (value, fieldName) => {
  if (!value || value.toString().trim() === '') {
    return { valid: false, message: `${fieldName} is required` };
  }
  return { valid: true, message: '' };
};

export const validateProjectName = (name) => {
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { valid: false, message: 'Project name must be at least 2 characters' };
  }
  if (trimmed.length > 100) {
    return { valid: false, message: 'Project name must be less than 100 characters' };
  }
  return { valid: true, message: '' };
};

export const validateFormField = (fieldName, value) => {
  switch (fieldName) {
    case 'email':
      if (!value) return { valid: false, message: 'Email is required' };
      if (!validateEmail(value)) return { valid: false, message: 'Invalid email format' };
      return { valid: true, message: '' };
    
    case 'password':
      if (!value) return { valid: false, message: 'Password is required' };
      return validatePassword(value);
    
    case 'name':
      if (!value) return { valid: false, message: 'Name is required' };
      return validateName(value);
    
    case 'title':
      if (!value) return { valid: false, message: 'Title is required' };
      return validateTitle(value);
    
    case 'description':
      return validateDescription(value);
    
    case 'dueDate':
      return validateDueDate(value);
    
    case 'projectName':
      if (!value) return { valid: false, message: 'Project name is required' };
      return validateProjectName(value);
    
    default:
      return { valid: true, message: '' };
  }
};
