import { getLiveRange } from './getLiveRange';

// In test mode, monthUtils.currentDay() returns '2017-01-01'
const EARLIEST = '2015-01-01';
const LATEST = '2017-01-01';

describe('getLiveRange', () => {
  describe('Last 30 days', () => {
    it('returns the last 30 days ending today', () => {
      const [start, end] = getLiveRange(
        'Last 30 days',
        EARLIEST,
        LATEST,
        false,
      );
      // currentDay() = '2017-01-01', so 29 days before = '2016-12-03'
      expect(start).toBe('2016-12-03');
      expect(end).toBe('2017-01-01');
    });

    it('is not affected by the includeCurrentInterval flag', () => {
      const [startExclude, endExclude] = getLiveRange(
        'Last 30 days',
        EARLIEST,
        LATEST,
        false,
      );
      const [startInclude, endInclude] = getLiveRange(
        'Last 30 days',
        EARLIEST,
        LATEST,
        true,
      );
      expect(startExclude).toBe(startInclude);
      expect(endExclude).toBe(endInclude);
    });

    it('clamps start date to earliestTransaction when data starts later', () => {
      const [start, end] = getLiveRange(
        'Last 30 days',
        '2016-12-20',
        LATEST,
        false,
      );
      expect(start).toBe('2016-12-20');
      expect(end).toBe('2017-01-01');
    });

    it('returns the live range even when latestTransaction precedes today', () => {
      const [start, end] = getLiveRange(
        'Last 30 days',
        EARLIEST,
        '2016-12-25',
        false,
      );
      expect(start).toBe('2016-12-03');
      expect(end).toBe('2017-01-01');
    });

    it('returns sliding-window mode', () => {
      const [, , mode] = getLiveRange('Last 30 days', EARLIEST, LATEST, false);
      expect(mode).toBe('sliding-window');
    });
  });

  describe('Year to date', () => {
    it('ends today even when latestTransaction precedes today', () => {
      const [start, end] = getLiveRange(
        'Year to date',
        EARLIEST,
        '2016-12-25',
        false,
      );

      expect(start).toBe('2017-01-01');
      expect(end).toBe('2017-01-01');
    });
  });

  describe('Current quarter', () => {
    it('returns the full quarter containing today (Q1: Jan-Mar)', () => {
      const [start, end] = getLiveRange(
        'Current quarter',
        EARLIEST,
        LATEST,
        false,
      );
      // currentMonth() = '2017-01', so the quarter is Jan-Mar 2017
      expect(start).toBe('2017-01-01');
      expect(end).toBe('2017-03-31');
    });

    it('clamps start date to earliestTransaction when data starts later', () => {
      const [start, end] = getLiveRange(
        'Current quarter',
        '2017-02-15',
        LATEST,
        false,
      );
      expect(start).toBe('2017-02-15');
      expect(end).toBe('2017-03-31');
    });
  });

  describe('Previous quarter', () => {
    it('returns the full previous quarter (Q4 of the prior year: Oct-Dec)', () => {
      const [start, end] = getLiveRange(
        'Previous quarter',
        EARLIEST,
        LATEST,
        false,
      );
      // currentMonth() = '2017-01', so the previous quarter is Oct-Dec 2016
      expect(start).toBe('2016-10-01');
      expect(end).toBe('2016-12-31');
    });
  });

  describe('Last month', () => {
    it('returns the previous month even when includeCurrentInterval is true', () => {
      const [start, end] = getLiveRange('Last month', EARLIEST, LATEST, true);
      expect(start).toBe('2016-12-01');
      expect(end).toBe('2016-12-31');
    });

    it('does not invert range when earliestTransaction is after last month', () => {
      const [start, end] = getLiveRange(
        'Last month',
        '2017-01-01',
        LATEST,
        false,
      );
      expect(start).toBe('2016-12-01');
      expect(end).toBe('2016-12-31');
    });
  });

  describe('Rolling window, rolling every year', () => {
    it('moves a past window forward to the occurrence containing today', () => {
      // currentDay() = '2017-01-01', which falls in the 2016/17 UK tax year
      const [start, end] = getLiveRange(
        'Rolling window',
        EARLIEST,
        LATEST,
        false,
        '0',
        { start: '2012-04-06', end: '2013-04-05', rollEvery: 'year' },
      );
      expect(start).toBe('2016-04-06');
      expect(end).toBe('2017-04-05');
    });

    it('moves a future window back to the latest one that has started', () => {
      const [start, end] = getLiveRange(
        'Rolling window',
        EARLIEST,
        LATEST,
        false,
        '0',
        { start: '2019-07-01', end: '2020-06-30', rollEvery: 'year' },
      );
      expect(start).toBe('2016-07-01');
      expect(end).toBe('2017-06-30');
    });

    it('treats a window starting today as current', () => {
      const [start, end] = getLiveRange(
        'Rolling window',
        EARLIEST,
        LATEST,
        false,
        '0',
        { start: '2014-01-01', end: '2014-12-31', rollEvery: 'year' },
      );
      expect(start).toBe('2017-01-01');
      expect(end).toBe('2017-12-31');
    });

    it('is not clamped to the earliest transaction', () => {
      const [start] = getLiveRange(
        'Rolling window',
        '2016-09-01',
        LATEST,
        false,
        '0',
        { start: '2012-04-06', end: '2013-04-05', rollEvery: 'year' },
      );
      expect(start).toBe('2016-04-06');
    });
  });

  describe('Rolling window, rolling every month', () => {
    it('wraps into the next month when the end day is before the start', () => {
      // currentDay() = '2017-01-01', so the 25th - 24th window began in December
      const [start, end] = getLiveRange(
        'Rolling window',
        EARLIEST,
        LATEST,
        false,
        '0',
        { start: '2014-06-25', end: '2014-07-24', rollEvery: 'month' },
      );
      expect(start).toBe('2016-12-25');
      expect(end).toBe('2017-01-24');
    });

    it('stays within the month when the end day is after the start', () => {
      const [start, end] = getLiveRange(
        'Rolling window',
        EARLIEST,
        LATEST,
        false,
        '0',
        { start: '2014-06-01', end: '2014-06-15', rollEvery: 'month' },
      );
      expect(start).toBe('2017-01-01');
      expect(end).toBe('2017-01-15');
    });

    it('caps days at the 28th', () => {
      const [start, end] = getLiveRange(
        'Rolling window',
        EARLIEST,
        LATEST,
        false,
        '0',
        { start: '2014-05-31', end: '2014-06-30', rollEvery: 'month' },
      );
      expect(start).toBe('2016-12-28');
      expect(end).toBe('2016-12-28');
    });
  });
});
