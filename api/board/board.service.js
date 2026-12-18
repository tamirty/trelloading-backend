import { ObjectId } from 'mongodb'

import { logger } from '../../services/logger.service.js'
import { makeId } from '../../services/util.service.js'
import { dbService } from '../../services/db.service.js'
import { asyncLocalStorage } from '../../services/als.service.js'

const PAGE_SIZE = 3

export const boardService = {
	remove,
	query,
	getById,
	add,
	update,
	addBoardMsg,
	removeBoardMsg,
}

async function query(filterBy = { txt: '' }) {
	try {
		const criteria = _buildCriteria(filterBy)
		const sort = _buildSort(filterBy)

		const collection = await dbService.getCollection('board')
		var boardCursor = await collection.find(criteria, { sort })

		if (filterBy.pageIdx !== undefined) {
			boardCursor.skip(filterBy.pageIdx * PAGE_SIZE).limit(PAGE_SIZE)
		}

		const boards = boardCursor.toArray()
		return boards
	} catch (err) {
		logger.error('cannot find boards', err)
		throw err
	}
}

async function getById(boardId) {
	try {
		const criteria = { _id: ObjectId.createFromHexString(boardId) }

		const collection = await dbService.getCollection('board')
		const board = await collection.findOne(criteria)
		if (!board) return null
		board.createdAt = board._id.getTimestamp()
		return board
	} catch (err) {
		logger.error(`while finding board ${boardId}`, err)
		throw err
	}
}

async function remove(boardId) {
	const collection = await dbService.getCollection('board')

	const result = await collection.deleteOne({ _id: boardId })

	if (!result.deletedCount) {
		throw new Error('Board not found')
	}

	return boardId.toString()
}

async function add(board) {
	try {
		const collection = await dbService.getCollection('board')
		await collection.insertOne(board)

		return board
	} catch (err) {
		logger.error('cannot insert board', err)
		throw err
	}
}

async function update(board, boardToUpdate) {
	try {
		const updatedBoard = { ...board, ...boardToUpdate }

		const boardToSave = {
			title: updatedBoard.title,
			isStarred: updatedBoard.isStarred,
			archivedAt: updatedBoard.archivedAt,
			style: updatedBoard.style,
			members: updatedBoard.members,
			labels: updatedBoard.labels,
			groups: updatedBoard.groups,
			activities: updatedBoard.activities,
		}

		const collection = await dbService.getCollection('board')

		await collection.updateOne(
			{ _id: board._id },
			{ $set: boardToSave }
		)

		return { ...board, ...boardToSave }

	} catch (err) {
		logger.error('Cannot update board', err)
		throw err
	}
}

async function addBoardMsg(boardId, msg) {
	try {
		const criteria = { _id: ObjectId.createFromHexString(boardId) }
		msg.id = makeId()

		const collection = await dbService.getCollection('board')
		await collection.updateOne(criteria, { $push: { msgs: msg } })

		return msg
	} catch (err) {
		logger.error(`cannot add board msg ${boardId}`, err)
		throw err
	}
}

async function removeBoardMsg(boardId, msgId) {
	try {
		const criteria = { _id: ObjectId.createFromHexString(boardId) }

		const collection = await dbService.getCollection('board')
		await collection.updateOne(criteria, { $pull: { msgs: { id: msgId } } })

		return msgId
	} catch (err) {
		logger.error(`cannot remove board msg ${boardId}`, err)
		throw err
	}
}

function _buildCriteria(filterBy) {
	const criteria = {}

	if (filterBy.txt) {
		criteria.title = {
			$regex: filterBy.txt,
			$options: 'i'
		}
	}

	return criteria
}

function _buildSort(filterBy) {
	if (!filterBy.sortField) return {}
	return { [filterBy.sortField]: filterBy.sortDir }
}