IF OBJECT_ID('Organizations') IS NULL
BEGIN
CREATE TABLE Organizations(Id int PRIMARY KEY, Name nvarchar(180) NOT NULL, LoanDays int NOT NULL DEFAULT 14 CHECK(LoanDays BETWEEN 1 AND 90), HoldHours int NOT NULL DEFAULT 48 CHECK(HoldHours BETWEEN 1 AND 168));
CREATE TABLE Users(Id int IDENTITY PRIMARY KEY, OrganizationId int NOT NULL REFERENCES Organizations(Id), Name nvarchar(160) NOT NULL, Email nvarchar(180) NOT NULL, PasswordHash nvarchar(600) NOT NULL, Role varchar(20) NOT NULL CHECK(Role IN('reader','librarian','admin')), Active bit NOT NULL DEFAULT 1, SecurityStamp uniqueidentifier NOT NULL DEFAULT NEWID(), UNIQUE(OrganizationId,Email));
CREATE TABLE Books(Id int IDENTITY PRIMARY KEY, OrganizationId int NOT NULL REFERENCES Organizations(Id), Title nvarchar(200) NOT NULL, Author nvarchar(180) NOT NULL, Isbn nvarchar(30) NULL, Category nvarchar(80) NOT NULL, Language varchar(8) NOT NULL, Description nvarchar(3000) NOT NULL, Cover varchar(30) NOT NULL DEFAULT 'lavender', PublishedYear int NOT NULL DEFAULT 2020, Archived bit NOT NULL DEFAULT 0);
CREATE TABLE Copies(Id int IDENTITY PRIMARY KEY, OrganizationId int NOT NULL REFERENCES Organizations(Id), BookId int NOT NULL REFERENCES Books(Id), InventoryNumber nvarchar(50) NOT NULL, Location nvarchar(180) NOT NULL, State varchar(20) NOT NULL DEFAULT 'available' CHECK(State IN('available','held','loaned','withdrawn')), UNIQUE(OrganizationId,InventoryNumber));
CREATE TABLE Loans(Id int IDENTITY PRIMARY KEY, OrganizationId int NOT NULL REFERENCES Organizations(Id), UserId int NOT NULL REFERENCES Users(Id), CopyId int NOT NULL REFERENCES Copies(Id), IssuedAt datetime2 NOT NULL, DueAt datetime2 NOT NULL, ReturnedAt datetime2 NULL);
CREATE UNIQUE INDEX UX_Loans_Open ON Loans(CopyId) WHERE ReturnedAt IS NULL;
CREATE TABLE Reservations(Id int IDENTITY PRIMARY KEY, OrganizationId int NOT NULL REFERENCES Organizations(Id), UserId int NOT NULL REFERENCES Users(Id), BookId int NOT NULL REFERENCES Books(Id), CopyId int NULL REFERENCES Copies(Id), RequestedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME(), ReadyAt datetime2 NULL, ExpiresAt datetime2 NULL, State varchar(20) NOT NULL CHECK(State IN('waiting','ready','completed','cancelled','expired')), Active bit NOT NULL DEFAULT 1);
CREATE UNIQUE INDEX UX_Reservations_Active ON Reservations(OrganizationId,UserId,BookId) WHERE Active=1;
CREATE UNIQUE INDEX UX_Reservations_Ready ON Reservations(CopyId) WHERE State='ready';
CREATE INDEX IX_Queue ON Reservations(OrganizationId,BookId,State,RequestedAt,Id);
CREATE TABLE Favorites(UserId int NOT NULL REFERENCES Users(Id), BookId int NOT NULL REFERENCES Books(Id), PRIMARY KEY(UserId,BookId));
CREATE TABLE Notifications(Id int IDENTITY PRIMARY KEY, UserId int NOT NULL REFERENCES Users(Id), Kind varchar(30) NOT NULL, BookId int NULL REFERENCES Books(Id), CreatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME(), Seen bit NOT NULL DEFAULT 0);
CREATE TABLE Operations(UserId int NOT NULL REFERENCES Users(Id), RequestId uniqueidentifier NOT NULL, Fingerprint varchar(64) NOT NULL, Result nvarchar(max) NOT NULL, CreatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME(), PRIMARY KEY(UserId,RequestId));
CREATE TABLE Audit(Id bigint IDENTITY PRIMARY KEY, OrganizationId int NOT NULL, UserId int NOT NULL, Action varchar(60) NOT NULL, EntityId int NOT NULL, CreatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME());
INSERT Organizations(Id,Name) VALUES(1,N'KITAP University'),(2,N'Демо мектеп / Демо школа');
END;
