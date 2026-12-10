import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRouteMetrics,
  formatDurationSpanish,
  haversineDistanceKm,
  latLngToTileXY,
  searchPlacesWithSuggestion,
  sortPlacesByProximity,
} from './routeLogic';
import { Place } from '../data/places';

function makePlace(
  id: string,
  name: string,
  lat: number,
  lng: number,
  durationMinutes = 60
): Place {
  return {
    id,
    name,
    category: 'Historia',
    subtitle: 'Lugar de prueba',
    durationMinutes,
    durationLabel: formatDurationSpanish(durationMinutes),
    lat,
    lng,
    mapPosition: { x: 50, y: 50 },
    activeMapPosition: { x: 50, y: 50 },
    verified: true,
    sourceLabel: 'Fuente oficial',
    fullSourceLabel: 'Fuente oficial',
    sourceUrl: 'https://maps.google.com',
    walkingDirectionHint: `Camina hacia ${name}`,
    walkingMinutesFromPrev: 10,
    bullets: [name],
    tabs: { historia: [name], arquitectura: [name], curiosidades: [name] },
    audioScript: name,
    illustrationType: 'catedral',
    isCustom: true,
  };
}

test('formatDurationSpanish formats hours and minutes in Spanish', () => {
  assert.equal(formatDurationSpanish(45), '45 min');
  assert.equal(formatDurationSpanish(60), '1 h');
  assert.equal(formatDurationSpanish(320), '5 h 20 min');
  assert.equal(formatDurationSpanish(570), '9 h 30 min');
});

test('haversineDistanceKm computes realistic urban walking distance in Madrid', () => {
  const distKm = haversineDistanceKm(40.4138, -3.6921, 40.418, -3.7143);
  assert.ok(distKm > 1.8 && distKm < 3.0);
});

test('sortPlacesByProximity orders GPS coordinates using Nearest-Neighbor TSP', () => {
  const north = makePlace('p-north', 'Templo de Debod', 40.424, -3.7178);
  const middle = makePlace('p-mid', 'Palacio Real', 40.418, -3.7143);
  const south = makePlace('p-south', 'Museo del Prado', 40.4138, -3.6921);

  const sorted = sortPlacesByProximity([south, middle, north]);
  assert.equal(sorted[0].id, 'p-north');
  assert.equal(sorted[1].id, 'p-mid');
  assert.equal(sorted[2].id, 'p-south');
});

test('calculateRouteMetrics computes schedule, walking intervals, and overload threshold', () => {
  const places = [
    makePlace('p1', 'Lugar 1', 40.424, -3.7178, 90),
    makePlace('p2', 'Lugar 2', 40.418, -3.7143, 90),
    makePlace('p3', 'Lugar 3', 40.4138, -3.6921, 90),
    makePlace('p4', 'Lugar 4', 40.4153, -3.6845, 90),
    makePlace('p5', 'Lugar 5', 40.419, -3.693, 90),
    makePlace('p6', 'Lugar 6', 40.42, -3.705, 90),
  ];

  const shortMetrics = calculateRouteMetrics(['p1', 'p2'], '10:00', places);
  assert.equal(shortMetrics.totalPlaces, 2);
  assert.equal(shortMetrics.stops[0].arrivalTime, '10:00');
  assert.equal(shortMetrics.isTooLong, false);

  const longMetrics = calculateRouteMetrics(
    places.map((p) => p.id),
    '10:00',
    places
  );
  assert.equal(longMetrics.totalPlaces, 6);
  assert.equal(longMetrics.isTooLong, true);
});

test('searchPlacesWithSuggestion returns fuzzy suggestion when no exact match exists', () => {
  const catalog = [
    makePlace('prado', 'Museo del Prado', 40.4138, -3.6921),
    makePlace('retiro', 'Parque de El Retiro', 40.4153, -3.6845),
  ];
  const res = searchPlacesWithSuggestion('Mseo dl Prdo', catalog);
  assert.equal(res.exactMatches.length, 0);
  assert.equal(res.didYouMean?.name, 'Museo del Prado');
});

test('latLngToTileXY computes valid OpenStreetMap Web Mercator tile coordinates for Madrid', () => {
  const tile = latLngToTileXY(40.4168, -3.7038, 14);
  assert.equal(tile.z, 14);
  assert.ok(tile.x > 7900 && tile.x < 8200);
  assert.ok(tile.y > 6100 && tile.y < 6300);
});
