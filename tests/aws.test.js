import { test, expect } from 'vitest'
import { isAws } from '../hosting/sqlserver.js'
test('only Amazon’s own addresses get Amazon’s certificates', () => { expect(isAws('udupi.abc123.ap-south-1.rds.amazonaws.com')).toBe(true); for (const x of ['udupi.database.windows.net', 'x.rds.amazonaws.com.bad.in', 'localhost']) expect(isAws(x)).toBe(false) })
