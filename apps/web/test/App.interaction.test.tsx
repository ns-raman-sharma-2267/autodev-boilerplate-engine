import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';

import type { Boilerplate } from '../src/types/boilerplate.js';

import { boilerplateFixture } from './utils/boilerplateFixtures.js';

const listBoilerplatesMock = jest.fn<() => Promise<Boilerplate[]>>();
const createBoilerplateMock = jest.fn<() => Promise<Boilerplate>>();

await jest.unstable_mockModule('../src/services/apiClient.js', () => ({
  apiClient: {
    listBoilerplates: listBoilerplatesMock,
    createBoilerplate: createBoilerplateMock,
  },
}));

const { App } = await import('../src/App.js');

describe('App user interactions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    createBoilerplateMock.mockResolvedValue(boilerplateFixture);
  });

  it('retries loading when user clicks Retry after an error', async () => {
    listBoilerplatesMock
      .mockRejectedValueOnce(new Error('first request failed'))
      .mockResolvedValueOnce([boilerplateFixture]);

    render(<App />);

    const retryButton = await screen.findByRole('button', { name: 'Retry' });
    expect(screen.getByTestId('status-pill').textContent).toBe('error');

    fireEvent.click(retryButton);

    expect(await screen.findByText(boilerplateFixture.name)).not.toBeNull();
    expect(screen.getByTestId('status-pill').textContent).toBe('ready');
    expect(screen.queryByText('Failed to load boilerplates.')).toBeNull();
    expect(listBoilerplatesMock).toHaveBeenCalledTimes(2);
  });

  it('creates a boilerplate from the form and prepends it to the list', async () => {
    listBoilerplatesMock.mockResolvedValue([boilerplateFixture]);
    createBoilerplateMock.mockResolvedValueOnce({
      ...boilerplateFixture,
      id: 'created-1',
      name: 'SaaS Starter',
      description: 'Starter with auth, billing, and observability.',
      status: 'active',
    });

    render(<App />);

    expect(await screen.findByText(boilerplateFixture.name)).not.toBeNull();

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'SaaS Starter' } });
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Starter with auth, billing, and observability.' },
    });
    fireEvent.change(screen.getByLabelText('Stack (comma separated)'), {
      target: { value: 'MongoDB, Express, React, Node.js' },
    });
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'active' } });

    fireEvent.click(screen.getByRole('button', { name: 'Create boilerplate' }));

    expect(await screen.findByText('SaaS Starter')).not.toBeNull();
    expect(createBoilerplateMock).toHaveBeenCalledTimes(1);
    expect(createBoilerplateMock).toHaveBeenCalledWith({
      name: 'SaaS Starter',
      description: 'Starter with auth, billing, and observability.',
      stack: ['MongoDB', 'Express', 'React', 'Node.js'],
      status: 'active',
    });
  });
});
