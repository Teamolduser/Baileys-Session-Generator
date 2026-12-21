FROM node:lts

RUN apt update
RUN apt upgrade -y
RUN npm install -g corepack && corepack enable && corepack prepare yarn@stable --activate

WORKDIR /app
COPY .yarnrc.yml package.json yarn.lock ./
RUN yarn install

COPY . .

EXPOSE 8000
CMD ["yarn", "start"]
