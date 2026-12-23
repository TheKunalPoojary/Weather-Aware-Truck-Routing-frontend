import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './client'

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

afterEach(() => vi.unstubAllGlobals())

describe('geocode fallback', () => {
  it('asks Photon directly when the backend cannot search', async () => {
    const seattle = {
      properties: { name: 'Seattle', state: 'Washington', countrycode: 'US' },
      geometry: { coordinates: [-122.33, 47.6] },
    }
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(reply(502, { detail: 'Place search is unavailable.' }))
        .mockResolvedValueOnce(reply(200, { features: [seattle, seattle] })),
    )
    await expect(api.geocode('Seattle')).resolves.toEqual({
      results: [{ label: 'Seattle, Washington, US', lat: 47.6, lon: -122.33 }],
    })
  })

  it('uses Open-Meteo when Photon cannot be reached', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(reply(502, {}))
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockResolvedValueOnce(
          reply(200, {
            results: [{ name: 'Denver', admin1: 'Colorado', country_code: 'US', latitude: 39.74, longitude: -104.98 }],
          }),
        ),
    )
    await expect(api.geocode('Denver')).resolves.toEqual({
      results: [{ label: 'Denver, Colorado, US', lat: 39.74, lon: -104.98 }],
    })
  })

  it('does not retry a rejected query', async () => {
    const fetch = vi.fn().mockResolvedValue(reply(400, { detail: 'Query too short' }))
    vi.stubGlobal('fetch', fetch)
    await expect(api.geocode('a')).rejects.toThrow('Query too short')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
