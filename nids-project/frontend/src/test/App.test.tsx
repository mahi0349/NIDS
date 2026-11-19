import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import App from '../App';

describe('NIDS Frontend Application', () => {
  it('renders login screen when unauthenticated', () => {
    localStorage.clear();
    render(<App />);

    expect(screen.getByText(/Security Operations Center/i)).toBeInTheDocument();
    expect(screen.getByText(/Network Intrusion Detection System/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Enter username/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/••••••••/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In to SOC Console/i })).toBeInTheDocument();
  });
});
