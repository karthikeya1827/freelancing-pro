# Use Node.js 18 LTS
FROM node:18-alpine

# Set working directory
WORKDIR /usr/src/app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy application source
COPY . .

# Set environment
ENV NODE_ENV=production

# Expose the port (can be overridden by env PORT)
EXPOSE 6001

# Start the server
CMD ["node", "index.js"]