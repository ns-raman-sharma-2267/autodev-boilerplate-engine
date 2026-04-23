import { jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';

import type { Boilerplate } from '../src/types/boilerplate.js';

import { boilerplateFixture } from './utils/boilerplateFixtures.js';

const listBoilerplatesMock = jest.fn<() => Promise<Boilerplate[]>>();
const createBoilerplateMock = jest.fn();

await jest.unstable_mockModule('../src/services/apiClient.js', () => ({
  apiClient: {
    listBoilerplates: listBoilerplatesMock,
    createBoilerplate: createBoilerplateMock,
  },
}));

const { App } = await import('../src/App.js');

describe('App', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    createBoilerplateMock.mockResolvedValue(boilerplateFixture);
  });

  it('renders the product headline', async () => {
    listBoilerplatesMock.mockResolvedValue([]);

    render(<App />);

    expect(await screen.findByText(/AutoDev Boilerplate Engine/i)).toBeInTheDocument();
  });

  it('shows loading then renders boilerplate items from the API', async () => {
    listBoilerplatesMock.mockResolvedValue([boilerplateFixture]);

    render(<App />);

    expect(screen.getByTestId('status-pill')).toHaveTextContent('loading');
    expect(await screen.findByText(boilerplateFixture.name)).toBeInTheDocument();
    expect(screen.getByText(boilerplateFixture.description)).toBeInTheDocument();
    expect(screen.getByTestId('status-pill')).toHaveTextContent('ready');
  });

  it('renders an empty list state when API returns no items', async () => {
    listBoilerplatesMock.mockResolvedValue([]);

    render(<App />);

    expect(await screen.findByTestId('status-pill')).toHaveTextContent('ready');
    expect(await screen.findByText(/No matching boilerplates yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(screen.queryByText(/Failed to load boilerplates/i)).not.toBeInTheDocument();
  });

  it('renders error state when API fails', async () => {
    listBoilerplatesMock.mockRejectedValue(new Error('network failed'));

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load boilerplates.');
    expect(screen.getByTestId('status-pill')).toHaveTextContent('error');
  });
});
