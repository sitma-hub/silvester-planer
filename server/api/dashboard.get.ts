import { isItemDone, isTripDay, itemCategories } from '../../shared/trip'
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
  const openPolls = polls.filter(poll => !poll.closed)
  const pollsToVote = openPolls.filter(poll =>
    !poll.options.some(option => option.votes.some(vote => vote.id === user.id)),
  )

  const openClaims = items.filter(item =>
    item.claimedBy?.id === user.id
    && item.status !== 'erledigt'
    && item.status !== 'vorhanden',
  )
  const boardMeals = trip
    ? meals.filter(meal => isTripDay(meal.date, trip.startDate, trip.endDate))
    : meals

  return {
    categories: itemCategories.map(category => {
      const group = items.filter(item => item.category === category)
      return {
        category,
        total: group.length,
        done: group.filter(item => isItemDone(item)).length,
      }
    }),
    pollsToVote: pollsToVote.map(poll => ({ id: poll.id, question: poll.question })),
    openPollCount: openPolls.length,
    items: {
      total: items.length,
      distributed: items.filter(item => isItemDone(item)).length,
    },
    myOpenClaims: itemCategories.flatMap((category) => {
      const count = openClaims.filter(item => item.category === category).length
      return count > 0 ? [{ category, count }] : []
    }),
    meals: {
      total: boardMeals.length,
      withCook: boardMeals.filter(meal => meal.cooks.length > 0).length,
    },
    trip: trip
      ? {
          title: trip.title,
          startDate: trip.startDate,
          endDate: trip.endDate,
          checkIn: trip.checkIn,
          address: trip.address,
        }
      : null,
  }
})
