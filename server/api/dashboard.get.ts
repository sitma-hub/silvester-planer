import { itemCategories, berlinToday, isItemDone } from '../../shared/trip'
import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { getTripRow, listItemsForUser, listMeals, listPolls } from '../utils/queries'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const db = useDb()
  const trip = await getTripRow(db)
  const items = await listItemsForUser(db, user.id)
  const meals = await listMeals(db, user.id)
  const polls = await listPolls(db)
  const today = berlinToday()

  return {
    today,
    categories: itemCategories.map(category => {
      const group = items.filter(item => item.category === category)
      return {
        category,
        total: group.length,
        done: group.filter(item => isItemDone(item)).length,
      }
    }),
    myClaims: items.filter(item => item.claimedBy?.id === user.id && item.status !== 'erledigt' && item.status !== 'vorhanden'),
    todayMeals: meals.filter(meal => meal.date === today),
    openPolls: polls.filter(poll => !poll.closed).slice(0, 3),
    trip: trip
      ? {
          title: trip.title,
          startDate: trip.startDate,
          endDate: trip.endDate,
          checkIn: trip.checkIn,
        }
      : null,
  }
})
